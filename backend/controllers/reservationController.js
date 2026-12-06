const Book = require('../models/Book');
const BorrowRecord = require('../models/BorrowRecord');
const Reservation = require('../models/Reservation');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');

const computeQueuePositions = async (reservations) => {
  const bookIds = [...new Set(reservations.map((r) => String(r.book?._id || r.book)))];
  const allActive = await Reservation.find({
    book: { $in: bookIds },
    status: { $in: ['waiting', 'notified'] },
  })
    .sort({ createdAt: 1 })
    .lean();

  const queuesByBook = new Map();
  for (const item of allActive) {
    const bId = String(item.book);
    if (!queuesByBook.has(bId)) queuesByBook.set(bId, []);
    queuesByBook.get(bId).push(String(item._id));
  }

  return reservations.map((r) => {
    const obj = typeof r.toObject === 'function' ? r.toObject() : r;
    const bId = String(obj.book?._id || obj.book);
    const queue = queuesByBook.get(bId) || [];
    const pos = queue.indexOf(String(obj._id));
    return {
      ...obj,
      queuePosition: pos >= 0 ? pos + 1 : null,
    };
  });
};

exports.createReservation = async (req, res, next) => {
  try {
    const { bookId, notes } = req.body;
    if (!bookId) {
      return res.status(400).json({
        success: false,
        message: 'Book ID is required to place a reservation.',
      });
    }

    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    if (book.availableQuantity > 0) {
      return res.status(400).json({
        success: false,
        message: `"${book.title}" currently has ${book.availableQuantity} copy/copies available on Shelf ${book.shelfNumber}. Reservations are only for unavailable books.`,
      });
    }

    const activeBorrow = await BorrowRecord.findOne({
      book: book._id,
      student: req.user._id,
      status: { $in: ['issued', 'overdue'] },
    });
    if (activeBorrow) {
      return res.status(400).json({
        success: false,
        message: `You already have "${book.title}" borrowed.`,
      });
    }

    const existing = await Reservation.findOne({
      book: book._id,
      student: req.user._id,
      status: { $in: ['waiting', 'notified'] },
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `You already have an active reservation for "${book.title}".`,
      });
    }

    const reservation = await Reservation.create({
      book: book._id,
      student: req.user._id,
      status: 'waiting',
      notes: notes || '',
    });

    await reservation.populate([
      { path: 'book', select: 'title author isbn shelfNumber availableQuantity' },
      { path: 'student', select: 'name email memberId' },
    ]);

    const [enriched] = await computeQueuePositions([reservation]);

    await logActivity({
      userId: req.user._id,
      action: 'RESERVATION_CREATED',
      entityType: 'Reservation',
      entityId: reservation._id,
      description: `${req.user.name} reserved "${book.title}" (Queue #${enriched.queuePosition})`,
      req,
    });

    res.status(201).json({
      success: true,
      message: `Reserved "${book.title}". You are #${enriched.queuePosition} in the waiting queue.`,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
};

exports.getReservations = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};

    if (req.user.role === 'student') {
      filter.student = req.user._id;
    }
    if (status && status !== 'all') {
      filter.status = status;
    }

    const reservations = await Reservation.find(filter)
      .populate({
        path: 'book',
        select: 'title author isbn shelfNumber availableQuantity totalQuantity coverImage',
      })
      .populate('student', 'name email memberId department')
      .sort({ createdAt: 1 });

    const enriched = await computeQueuePositions(reservations);

    res.json({
      success: true,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
};

exports.getMyReservations = async (req, res, next) => {
  try {
    const reservations = await Reservation.find({ student: req.user._id })
      .populate('book', 'title author isbn shelfNumber availableQuantity coverImage')
      .sort({ createdAt: -1 });

    const enriched = await computeQueuePositions(reservations);

    res.json({
      success: true,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
};

exports.cancelReservation = async (req, res, next) => {
  try {
    const reservation = await Reservation.findById(req.params.id).populate(
      'book',
      'title availableQuantity shelfNumber'
    );

    if (!reservation) {
      return res
        .status(404)
        .json({ success: false, message: 'Reservation not found.' });
    }

    if (
      req.user.role === 'student' &&
      String(reservation.student) !== String(req.user._id)
    ) {
      return res.status(403).json({
        success: false,
        message: 'You can only cancel your own reservations.',
      });
    }

    if (!['waiting', 'notified'].includes(reservation.status)) {
      return res.status(400).json({
        success: false,
        message: `Reservation is already ${reservation.status}.`,
      });
    }

    const wasNotified = reservation.status === 'notified';
    reservation.status = 'cancelled';
    reservation.cancelledAt = new Date();
    await reservation.save();

    if (wasNotified && reservation.book?.availableQuantity > 0) {
      const nextWaiting = await Reservation.findOne({
        book: reservation.book._id,
        status: 'waiting',
      }).sort({ createdAt: 1 });

      if (nextWaiting) {
        nextWaiting.status = 'notified';
        nextWaiting.notifiedAt = new Date();
        nextWaiting.expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
        await nextWaiting.save();

        await createNotification({
          recipientId: nextWaiting.student,
          type: 'reservation_available',
          title: 'Reserved Book Available!',
          message: `"${reservation.book.title}" is now ready for you at Shelf ${reservation.book.shelfNumber}.`,
          relatedBook: reservation.book._id,
        });
      }
    }

    await logActivity({
      userId: req.user._id,
      action: 'RESERVATION_CANCELLED',
      entityType: 'Reservation',
      entityId: reservation._id,
      description: `Cancelled reservation for "${reservation.book?.title}"`,
      req,
    });

    res.json({
      success: true,
      message: 'Reservation cancelled.',
      data: reservation,
    });
  } catch (error) {
    next(error);
  }
};

exports.notifyReservation = async (req, res, next) => {
  try {
    const reservation = await Reservation.findById(req.params.id)
      .populate('book', 'title shelfNumber availableQuantity')
      .populate('student', 'name email');

    if (!reservation) {
      return res
        .status(404)
        .json({ success: false, message: 'Reservation not found.' });
    }

    if (reservation.status !== 'waiting' && reservation.status !== 'notified') {
      return res.status(400).json({
        success: false,
        message: `Cannot notify reservation in "${reservation.status}" state.`,
      });
    }

    reservation.status = 'notified';
    reservation.notifiedAt = new Date();
    reservation.expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
    await reservation.save();

    await createNotification({
      recipientId: reservation.student._id,
      type: 'reservation_available',
      title: 'Reserved Book Ready for Pickup',
      message: `Hello ${reservation.student.name}, "${reservation.book.title}" is ready for pickup at Shelf ${reservation.book.shelfNumber}. Please collect within 48 hours.`,
      relatedBook: reservation.book._id,
    });

    await logActivity({
      userId: req.user._id,
      action: 'RESERVATION_NOTIFIED',
      entityType: 'Reservation',
      entityId: reservation._id,
      description: `Notified ${reservation.student.name} that "${reservation.book.title}" is available`,
      req,
    });

    res.json({
      success: true,
      message: `Notification sent to ${reservation.student.name}.`,
      data: reservation,
    });
  } catch (error) {
    next(error);
  }
};

exports.fulfillReservation = async (req, res, next) => {
  try {
    const reservation = await Reservation.findById(req.params.id).populate(
      'book',
      'title'
    );
    if (!reservation) {
      return res
        .status(404)
        .json({ success: false, message: 'Reservation not found.' });
    }

    reservation.status = 'fulfilled';
    reservation.fulfilledAt = new Date();
    await reservation.save();

    await logActivity({
      userId: req.user._id,
      action: 'RESERVATION_FULFILLED',
      entityType: 'Reservation',
      entityId: reservation._id,
      description: `Marked reservation for "${reservation.book?.title}" as fulfilled`,
      req,
    });

    res.json({
      success: true,
      message: 'Reservation marked as fulfilled.',
      data: reservation,
    });
  } catch (error) {
    next(error);
  }
};
