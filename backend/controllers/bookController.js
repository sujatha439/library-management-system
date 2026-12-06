const QRCode = require('qrcode');
const Book = require('../models/Book');
const BorrowRecord = require('../models/BorrowRecord');
const Reservation = require('../models/Reservation');
const { logActivity } = require('../services/activityService');

const generateQRDataUrl = async (qrPayload) => {
  return QRCode.toDataURL(qrPayload, {
    width: 280,
    margin: 2,
    color: {
      dark: '#0f1b36',
      light: '#ffffff',
    },
  });
};

exports.getBooks = async (req, res, next) => {
  try {
    const {
      search,
      category,
      availability,
      sort = 'newest',
      page = 1,
      limit = 50,
    } = req.query;

    const filter = {};

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [
        { title: regex },
        { author: regex },
        { isbn: regex },
        { publisher: regex },
        { shelfNumber: regex },
        { qrCode: regex },
      ];
    }

    if (category && category !== 'all') {
      filter.category = category;
    }

    if (availability === 'available') {
      filter.availableQuantity = { $gt: 0 };
    } else if (availability === 'unavailable') {
      filter.availableQuantity = 0;
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'title') sortObj = { title: 1 };
    else if (sort === 'popular') sortObj = { borrowCount: -1, createdAt: -1 };
    else if (sort === 'year') sortObj = { publicationYear: -1 };

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [books, total] = await Promise.all([
      Book.find(filter)
        .populate('category', 'name slug color')
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Book.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: books,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getBookById = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id)
      .populate('category', 'name slug color')
      .lean();

    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const [qrDataUrl, activeBorrows, waitingCount, studentBorrow, studentReservation] =
      await Promise.all([
        generateQRDataUrl(book.qrCode),
        BorrowRecord.find({
          book: book._id,
          status: { $in: ['issued', 'overdue'] },
        })
          .populate('student', 'name email memberId department')
          .sort({ dueDate: 1 }),
        Reservation.countDocuments({
          book: book._id,
          status: { $in: ['waiting', 'notified'] },
        }),
        req.user?.role === 'student'
          ? BorrowRecord.findOne({
              book: book._id,
              student: req.user._id,
              status: { $in: ['issued', 'overdue'] },
            })
          : null,
        req.user?.role === 'student'
          ? Reservation.findOne({
              book: book._id,
              student: req.user._id,
              status: { $in: ['waiting', 'notified'] },
            })
          : null,
      ]);

    res.json({
      success: true,
      data: {
        book,
        qrDataUrl,
        waitingCount,
        activeBorrows:
          req.user?.role === 'student' ? [] : activeBorrows,
        studentContext:
          req.user?.role === 'student'
            ? {
                hasActiveBorrow: Boolean(studentBorrow),
                activeReservation: studentReservation,
              }
            : null,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.resolveBookByQR = async (req, res, next) => {
  try {
    const code = decodeURIComponent(req.params.code || '').trim();
    if (!code) {
      return res.status(400).json({
        success: false,
        message: 'QR code value is required.',
      });
    }

    const book = await Book.findOne({
      $or: [
        { qrCode: code },
        { isbn: code.toUpperCase() },
        ...(code.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: code }] : []),
      ],
    })
      .populate('category', 'name slug color')
      .lean();

    if (!book) {
      return res.status(404).json({
        success: false,
        message: `No book found matching QR code or ISBN "${code}".`,
      });
    }

    const [qrDataUrl, activeBorrows, reservations] = await Promise.all([
      generateQRDataUrl(book.qrCode),
      BorrowRecord.find({
        book: book._id,
        status: { $in: ['issued', 'overdue'] },
      })
        .populate('student', 'name email memberId department')
        .sort({ dueDate: 1 }),
      Reservation.find({
        book: book._id,
        status: { $in: ['waiting', 'notified'] },
      })
        .populate('student', 'name email memberId')
        .sort({ createdAt: 1 }),
    ]);

    res.json({
      success: true,
      data: {
        book,
        qrDataUrl,
        activeBorrows,
        reservations,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.createBook = async (req, res, next) => {
  try {
    const {
      title,
      author,
      isbn,
      category,
      publisher,
      publicationYear,
      description,
      coverImage,
      totalQuantity,
      availableQuantity,
      shelfNumber,
    } = req.body;

    if (
      !title ||
      !author ||
      !isbn ||
      !category ||
      !publisher ||
      !publicationYear ||
      !totalQuantity ||
      !shelfNumber
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Title, author, ISBN, category, publisher, publication year, total quantity, and shelf number are required.',
      });
    }

    const normalizedIsbn = isbn.trim().toUpperCase();
    const duplicate = await Book.findOne({ isbn: normalizedIsbn });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: `A book with ISBN "${normalizedIsbn}" already exists.`,
      });
    }

    const total = Number(totalQuantity);
    const available =
      availableQuantity !== undefined && availableQuantity !== ''
        ? Number(availableQuantity)
        : total;

    if (total < 1 || available < 0 || available > total) {
      return res.status(400).json({
        success: false,
        message:
          'Invalid quantity values. Available quantity must be between 0 and total quantity.',
      });
    }

    const book = await Book.create({
      title,
      author,
      isbn: normalizedIsbn,
      category,
      publisher,
      publicationYear: Number(publicationYear),
      description: description || '',
      coverImage: coverImage || '',
      totalQuantity: total,
      availableQuantity: available,
      shelfNumber,
    });

    await book.populate('category', 'name slug color');

    await logActivity({
      userId: req.user._id,
      action: 'BOOK_CREATED',
      entityType: 'Book',
      entityId: book._id,
      description: `Added book "${book.title}" (ISBN: ${book.isbn}, Qty: ${book.totalQuantity})`,
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Book added successfully.',
      data: book,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const {
      title,
      author,
      isbn,
      category,
      publisher,
      publicationYear,
      description,
      coverImage,
      totalQuantity,
      shelfNumber,
    } = req.body;

    if (isbn && isbn.trim().toUpperCase() !== book.isbn) {
      const normalizedIsbn = isbn.trim().toUpperCase();
      const duplicate = await Book.findOne({
        isbn: normalizedIsbn,
        _id: { $ne: book._id },
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: `Another book with ISBN "${normalizedIsbn}" already exists.`,
        });
      }
      book.isbn = normalizedIsbn;
    }

    const issuedCount = await BorrowRecord.countDocuments({
      book: book._id,
      status: { $in: ['issued', 'overdue'] },
    });

    if (totalQuantity !== undefined) {
      const newTotal = Number(totalQuantity);
      if (newTotal < issuedCount) {
        return res.status(400).json({
          success: false,
          message: `Cannot reduce total quantity to ${newTotal} because ${issuedCount} copy/copies are currently issued.`,
        });
      }
      book.totalQuantity = newTotal;
      book.availableQuantity = newTotal - issuedCount;
    }

    if (title !== undefined) book.title = title;
    if (author !== undefined) book.author = author;
    if (category !== undefined) book.category = category;
    if (publisher !== undefined) book.publisher = publisher;
    if (publicationYear !== undefined)
      book.publicationYear = Number(publicationYear);
    if (description !== undefined) book.description = description;
    if (coverImage !== undefined) book.coverImage = coverImage;
    if (shelfNumber !== undefined) book.shelfNumber = shelfNumber;

    await book.save();
    await book.populate('category', 'name slug color');

    await logActivity({
      userId: req.user._id,
      action: 'BOOK_UPDATED',
      entityType: 'Book',
      entityId: book._id,
      description: `Updated book "${book.title}" (ISBN: ${book.isbn})`,
      req,
    });

    res.json({
      success: true,
      message: 'Book updated successfully.',
      data: book,
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    const activeBorrows = await BorrowRecord.countDocuments({
      book: book._id,
      status: { $in: ['issued', 'overdue'] },
    });

    if (activeBorrows > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete "${book.title}" because ${activeBorrows} copy/copies are currently issued.`,
      });
    }

    await Reservation.updateMany(
      { book: book._id, status: { $in: ['waiting', 'notified'] } },
      { $set: { status: 'cancelled', cancelledAt: new Date() } }
    );

    await Book.findByIdAndDelete(book._id);

    await logActivity({
      userId: req.user._id,
      action: 'BOOK_DELETED',
      entityType: 'Book',
      entityId: book._id,
      description: `Deleted book "${book.title}" (ISBN: ${book.isbn})`,
      req,
    });

    res.json({
      success: true,
      message: 'Book deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
