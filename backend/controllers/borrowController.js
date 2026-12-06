const Book = require('../models/Book');
const User = require('../models/User');
const BorrowRecord = require('../models/BorrowRecord');
const Reservation = require('../models/Reservation');
const Fine = require('../models/Fine');
const env = require('../config/env');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const {
  calculateDaysLate,
  syncOverdueAndReminders,
} = require('../services/overdueService');

const executeIssueBook = async ({ bookId, studentId, staffUser, notes = '', req }) => {
  const [book, student] = await Promise.all([
    Book.findById(bookId),
    User.findById(studentId),
  ]);

  if (!book) {
    const err = new Error('Book not found.');
    err.statusCode = 404;
    throw err;
  }

  if (!student || student.role !== 'student') {
    const err = new Error('Valid student account not found.');
    err.statusCode = 404;
    throw err;
  }

  if (!student.isActive) {
    const err = new Error('Student account is deactivated and cannot borrow books.');
    err.statusCode = 403;
    throw err;
  }

  if (book.availableQuantity <= 0) {
    const err = new Error(`"${book.title}" is currently unavailable (0 copies in stock).`);
    err.statusCode = 400;
    throw err;
  }

  const activeBorrows = await BorrowRecord.find({
    student: student._id,
    status: { $in: ['issued', 'overdue'] },
  });

  if (activeBorrows.length >= env.policy.maxBorrowLimit) {
    const err = new Error(
      `Borrow limit reached. ${student.name} already has ${activeBorrows.length} active book(s) (max ${env.policy.maxBorrowLimit}).`
    );
    err.statusCode = 400;
    throw err;
  }

  const duplicateActive = activeBorrows.find(
    (b) => String(b.book) === String(book._id)
  );
  if (duplicateActive) {
    const err = new Error(
      `${student.name} already has an active borrow for "${book.title}".`
    );
    err.statusCode = 409;
    throw err;
  }

  const issueDate = new Date();
  const dueDate = new Date(
    issueDate.getTime() + env.policy.defaultBorrowDays * 24 * 60 * 60 * 1000
  );

  const borrowRecord = await BorrowRecord.create({
    book: book._id,
    student: student._id,
    issuedBy: staffUser._id,
    issueDate,
    dueDate,
    status: 'issued',
    notes,
  });

  book.availableQuantity -= 1;
  book.borrowCount += 1;
  await book.save();

  await Reservation.findOneAndUpdate(
    {
      book: book._id,
      student: student._id,
      status: { $in: ['waiting', 'notified'] },
    },
    {
      $set: {
        status: 'fulfilled',
        fulfilledAt: new Date(),
      },
    }
  );

  const dueFormatted = dueDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  await createNotification({
    recipientId: student._id,
    type: 'book_issued',
    title: 'Book Issued Successfully',
    message: `"${book.title}" has been issued to you. Please return it by ${dueFormatted} to avoid late fees (₹${env.policy.finePerDay}/day).`,
    relatedBook: book._id,
    relatedBorrow: borrowRecord._id,
  });

  await logActivity({
    userId: staffUser._id,
    action: 'BOOK_ISSUED',
    entityType: 'BorrowRecord',
    entityId: borrowRecord._id,
    description: `Issued "${book.title}" to ${student.name} (${student.memberId})`,
    metadata: { bookId: book._id, studentId: student._id, dueDate },
    req,
  });

  await borrowRecord.populate([
    { path: 'book', select: 'title author isbn shelfNumber qrCode' },
    { path: 'student', select: 'name email memberId department' },
    { path: 'issuedBy', select: 'name role' },
  ]);

  return borrowRecord;
};

const executeReturnBook = async ({ borrowId, staffUser, notes = '', req }) => {
  const borrowRecord = await BorrowRecord.findById(borrowId)
    .populate('book')
    .populate('student', 'name email memberId');

  if (!borrowRecord) {
    const err = new Error('Borrow record not found.');
    err.statusCode = 404;
    throw err;
  }

  if (borrowRecord.status === 'returned') {
    const err = new Error('This book has already been returned.');
    err.statusCode = 400;
    throw err;
  }

  const returnDate = new Date();
  const rate = env.policy.finePerDay;
  const daysOverdue = calculateDaysLate(borrowRecord.dueDate, returnDate);
  const fineAmount = daysOverdue * rate;

  borrowRecord.status = 'returned';
  borrowRecord.returnDate = returnDate;
  borrowRecord.returnedTo = staffUser._id;
  borrowRecord.fineAmount = fineAmount;
  if (notes) {
    borrowRecord.notes = borrowRecord.notes
      ? `${borrowRecord.notes} | Return: ${notes}`
      : notes;
  }
  await borrowRecord.save();

  const book = await Book.findById(borrowRecord.book._id || borrowRecord.book);
  if (book) {
    book.availableQuantity = Math.min(
      book.totalQuantity,
      book.availableQuantity + 1
    );
    await book.save();
  }

  let fineRecord = null;
  if (fineAmount > 0) {
    fineRecord = await Fine.findOne({ borrowRecord: borrowRecord._id });
    if (!fineRecord) {
      fineRecord = await Fine.create({
        borrowRecord: borrowRecord._id,
        student: borrowRecord.student._id,
        book: book._id,
        daysOverdue,
        ratePerDay: rate,
        amount: fineAmount,
        status: 'pending',
      });
    } else if (fineRecord.status === 'pending') {
      fineRecord.daysOverdue = daysOverdue;
      fineRecord.amount = fineAmount;
      await fineRecord.save();
    }

    await createNotification({
      recipientId: borrowRecord.student._id,
      type: 'fine_created',
      title: 'Overdue Fine Recorded',
      message: `"${book?.title}" was returned ${daysOverdue} day(s) late. A fine of ₹${fineAmount} is pending payment.`,
      relatedBook: book?._id,
      relatedBorrow: borrowRecord._id,
    });
  }

  await createNotification({
    recipientId: borrowRecord.student._id,
    type: 'book_returned',
    title: 'Book Return Confirmed',
    message: `Thank you! Your return of "${book?.title}" has been recorded.${fineAmount > 0 ? ` Pending late fee: ₹${fineAmount}.` : ''}`,
    relatedBook: book?._id,
    relatedBorrow: borrowRecord._id,
  });

  if (book && book.availableQuantity > 0) {
    const nextWaiting = await Reservation.findOne({
      book: book._id,
      status: 'waiting',
    })
      .sort({ createdAt: 1 })
      .populate('student', 'name email');

    if (nextWaiting) {
      const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
      nextWaiting.status = 'notified';
      nextWaiting.notifiedAt = new Date();
      nextWaiting.expiresAt = expiresAt;
      await nextWaiting.save();

      await createNotification({
        recipientId: nextWaiting.student._id,
        type: 'reservation_available',
        title: 'Reserved Book Now Available!',
        message: `Good news! "${book.title}" is now available for pickup at Shelf ${book.shelfNumber}. Please collect it within 48 hours.`,
        relatedBook: book._id,
      });
    }
  }

  await logActivity({
    userId: staffUser._id,
    action: 'BOOK_RETURNED',
    entityType: 'BorrowRecord',
    entityId: borrowRecord._id,
    description: `Accepted return of "${book?.title}" from ${borrowRecord.student?.name}${fineAmount > 0 ? ` (Fine: ₹${fineAmount})` : ''}`,
    metadata: { daysOverdue, fineAmount },
    req,
  });

  await borrowRecord.populate([
    { path: 'book', select: 'title author isbn shelfNumber qrCode' },
    { path: 'student', select: 'name email memberId department' },
    { path: 'issuedBy', select: 'name role' },
    { path: 'returnedTo', select: 'name role' },
  ]);

  return { borrowRecord, fineRecord };
};

exports.issueBook = async (req, res, next) => {
  try {
    const { bookId, studentId, notes } = req.body;
    if (!bookId || !studentId) {
      return res.status(400).json({
        success: false,
        message: 'Both book and student are required to issue a book.',
      });
    }

    const record = await executeIssueBook({
      bookId,
      studentId,
      staffUser: req.user,
      notes,
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Book issued successfully.',
      data: record,
    });
  } catch (error) {
    next(error);
  }
};

exports.returnBook = async (req, res, next) => {
  try {
    const { notes } = req.body || {};
    const result = await executeReturnBook({
      borrowId: req.params.id,
      staffUser: req.user,
      notes,
      req,
    });

    res.json({
      success: true,
      message:
        result.fineRecord && result.fineRecord.amount > 0
          ? `Book returned. Overdue fine of ₹${result.fineRecord.amount} recorded.`
          : 'Book returned successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

exports.qrBorrowAction = async (req, res, next) => {
  try {
    const { qrCode, action, studentId, borrowRecordId, notes } = req.body;

    if (!qrCode || !['issue', 'return'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Valid qrCode and action ("issue" or "return") are required.',
      });
    }

    const code = qrCode.trim();
    const book = await Book.findOne({
      $or: [
        { qrCode: code },
        { isbn: code.toUpperCase() },
        ...(code.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: code }] : []),
      ],
    });

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'QR code does not match any book in the catalog.',
      });
    }

    if (action === 'issue') {
      if (!studentId) {
        return res.status(400).json({
          success: false,
          message: 'Please select a student to issue this book via QR.',
        });
      }
      const record = await executeIssueBook({
        bookId: book._id,
        studentId,
        staffUser: req.user,
        notes,
        req,
      });
      return res.status(201).json({
        success: true,
        message: `Issued "${book.title}" via QR scan.`,
        data: record,
      });
    }

    let targetBorrowId = borrowRecordId;
    if (!targetBorrowId && studentId) {
      const matchBorrow = await BorrowRecord.findOne({
        book: book._id,
        student: studentId,
        status: { $in: ['issued', 'overdue'] },
      });
      if (matchBorrow) targetBorrowId = matchBorrow._id;
    }

    if (!targetBorrowId) {
      const activeBorrows = await BorrowRecord.find({
        book: book._id,
        status: { $in: ['issued', 'overdue'] },
      });
      if (activeBorrows.length === 1) {
        targetBorrowId = activeBorrows[0]._id;
      } else if (activeBorrows.length === 0) {
        return res.status(400).json({
          success: false,
          message: `No active borrow records found for "${book.title}".`,
        });
      } else {
        return res.status(400).json({
          success: false,
          message: 'Multiple copies are issued. Please select which student is returning the book.',
        });
      }
    }

    const result = await executeReturnBook({
      borrowId: targetBorrowId,
      staffUser: req.user,
      notes,
      req,
    });

    res.json({
      success: true,
      message: `Returned "${book.title}" via QR scan.`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

exports.getBorrows = async (req, res, next) => {
  try {
    await syncOverdueAndReminders();

    const { status, search, studentId } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      if (status === 'active') {
        filter.status = { $in: ['issued', 'overdue'] };
      } else {
        filter.status = status;
      }
    }

    if (studentId) {
      filter.student = studentId;
    }

    let records = await BorrowRecord.find(filter)
      .populate({
        path: 'book',
        select: 'title author isbn shelfNumber qrCode category',
        populate: { path: 'category', select: 'name' },
      })
      .populate('student', 'name email memberId department')
      .populate('issuedBy', 'name role')
      .populate('returnedTo', 'name role')
      .sort({ createdAt: -1 })
      .lean();

    if (search) {
      const q = search.toLowerCase();
      records = records.filter(
        (r) =>
          r.book?.title?.toLowerCase().includes(q) ||
          r.book?.isbn?.toLowerCase().includes(q) ||
          r.student?.name?.toLowerCase().includes(q) ||
          r.student?.memberId?.toLowerCase().includes(q) ||
          r.student?.email?.toLowerCase().includes(q)
      );
    }

    res.json({
      success: true,
      data: records,
    });
  } catch (error) {
    next(error);
  }
};

exports.getMyBorrows = async (req, res, next) => {
  try {
    await syncOverdueAndReminders();

    const records = await BorrowRecord.find({ student: req.user._id })
      .populate({
        path: 'book',
        select: 'title author isbn shelfNumber coverImage category',
        populate: { path: 'category', select: 'name color' },
      })
      .populate('issuedBy', 'name')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      data: records,
    });
  } catch (error) {
    next(error);
  }
};

exports.syncOverdue = async (req, res, next) => {
  try {
    const result = await syncOverdueAndReminders();
    res.json({
      success: true,
      message: 'Overdue statuses, fines, and reminders synchronized.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
