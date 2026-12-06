const Book = require('../models/Book');
const User = require('../models/User');
const BorrowRecord = require('../models/BorrowRecord');
const Reservation = require('../models/Reservation');
const Fine = require('../models/Fine');
const ActivityLog = require('../models/ActivityLog');
const env = require('../config/env');
const { syncOverdueAndReminders } = require('../services/overdueService');

exports.getAdminDashboard = async (req, res, next) => {
  try {
    await syncOverdueAndReminders();

    const [
      bookAgg,
      totalStudents,
      totalLibrarians,
      issuedBooks,
      overdueBooks,
      pendingFinesAgg,
      activeReservations,
      mostBorrowedBooks,
      recentlyIssuedBooks,
      categoryDistribution,
    ] = await Promise.all([
      Book.aggregate([
        {
          $group: {
            _id: null,
            uniqueTitles: { $sum: 1 },
            totalCopies: { $sum: '$totalQuantity' },
            availableCopies: { $sum: '$availableQuantity' },
          },
        },
      ]),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'librarian' }),
      BorrowRecord.countDocuments({ status: { $in: ['issued', 'overdue'] } }),
      BorrowRecord.countDocuments({ status: 'overdue' }),
      Fine.aggregate([
        { $match: { status: 'pending' } },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
      Reservation.countDocuments({ status: { $in: ['waiting', 'notified'] } }),
      Book.find()
        .populate('category', 'name color')
        .sort({ borrowCount: -1, createdAt: -1 })
        .limit(6)
        .select('title author isbn borrowCount availableQuantity totalQuantity shelfNumber')
        .lean(),
      BorrowRecord.find()
        .populate('book', 'title isbn shelfNumber')
        .populate('student', 'name memberId department')
        .sort({ issueDate: -1 })
        .limit(8)
        .lean(),
      Book.aggregate([
        {
          $group: {
            _id: '$category',
            titles: { $sum: 1 },
            copies: { $sum: '$totalQuantity' },
          },
        },
        {
          $lookup: {
            from: 'categories',
            localField: '_id',
            foreignField: '_id',
            as: 'cat',
          },
        },
        { $unwind: '$cat' },
        {
          $project: {
            _id: 0,
            name: '$cat.name',
            color: '$cat.color',
            titles: 1,
            copies: 1,
          },
        },
        { $sort: { copies: -1 } },
      ]),
    ]);

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const [issuedMonthly, returnedMonthly] = await Promise.all([
      BorrowRecord.aggregate([
        { $match: { issueDate: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              year: { $year: '$issueDate' },
              month: { $month: '$issueDate' },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      BorrowRecord.aggregate([
        { $match: { returnDate: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              year: { $year: '$returnDate' },
              month: { $month: '$returnDate' },
            },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const issuedMap = new Map(
      issuedMonthly.map((m) => [`${m._id.year}-${m._id.month}`, m.count])
    );
    const returnedMap = new Map(
      returnedMonthly.map((m) => [`${m._id.year}-${m._id.month}`, m.count])
    );

    const monthlyBorrowStats = [];
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      monthlyBorrowStats.push({
        month: d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        issued: issuedMap.get(key) || 0,
        returned: returnedMap.get(key) || 0,
      });
    }

    const booksSummary = bookAgg[0] || {
      uniqueTitles: 0,
      totalCopies: 0,
      availableCopies: 0,
    };
    const fineSummary = pendingFinesAgg[0] || { totalAmount: 0, count: 0 };

    res.json({
      success: true,
      data: {
        stats: {
          totalBookTitles: booksSummary.uniqueTitles,
          totalBooks: booksSummary.totalCopies,
          availableBooks: booksSummary.availableCopies,
          issuedBooks,
          totalStudents,
          totalLibrarians,
          overdueBooks,
          pendingFinesAmount: fineSummary.totalAmount,
          pendingFinesCount: fineSummary.count,
          activeReservations,
        },
        monthlyBorrowStats,
        mostBorrowedBooks,
        recentlyIssuedBooks,
        categoryDistribution,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getLibrarianDashboard = async (req, res, next) => {
  try {
    await syncOverdueAndReminders();

    const twoDaysFromNow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);

    const [
      bookAgg,
      issuedBooks,
      overdueBooks,
      activeReservations,
      pendingFinesAgg,
      recentTransactions,
      dueSoonOrOverdue,
    ] = await Promise.all([
      Book.aggregate([
        {
          $group: {
            _id: null,
            totalCopies: { $sum: '$totalQuantity' },
            availableCopies: { $sum: '$availableQuantity' },
          },
        },
      ]),
      BorrowRecord.countDocuments({ status: { $in: ['issued', 'overdue'] } }),
      BorrowRecord.countDocuments({ status: 'overdue' }),
      Reservation.countDocuments({ status: { $in: ['waiting', 'notified'] } }),
      Fine.aggregate([
        { $match: { status: 'pending' } },
        { $group: { _id: null, totalAmount: { $sum: '$amount' } } },
      ]),
      BorrowRecord.find()
        .populate('book', 'title isbn shelfNumber')
        .populate('student', 'name memberId')
        .sort({ updatedAt: -1 })
        .limit(8)
        .lean(),
      BorrowRecord.find({
        status: { $in: ['issued', 'overdue'] },
        dueDate: { $lte: twoDaysFromNow },
      })
        .populate('book', 'title isbn')
        .populate('student', 'name memberId email phone')
        .sort({ dueDate: 1 })
        .limit(8)
        .lean(),
    ]);

    const booksSummary = bookAgg[0] || { totalCopies: 0, availableCopies: 0 };

    res.json({
      success: true,
      data: {
        stats: {
          totalBooks: booksSummary.totalCopies,
          availableBooks: booksSummary.availableCopies,
          issuedBooks,
          overdueBooks,
          activeReservations,
          pendingFinesAmount: pendingFinesAgg[0]?.totalAmount || 0,
        },
        recentTransactions,
        dueSoonOrOverdue,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getStudentDashboard = async (req, res, next) => {
  try {
    await syncOverdueAndReminders();

    const studentId = req.user._id;
    const [activeBorrows, recentHistory, reservations, fines] = await Promise.all([
      BorrowRecord.find({
        student: studentId,
        status: { $in: ['issued', 'overdue'] },
      })
        .populate({
          path: 'book',
          select: 'title author isbn shelfNumber coverImage category',
          populate: { path: 'category', select: 'name color' },
        })
        .sort({ dueDate: 1 })
        .lean(),
      BorrowRecord.find({ student: studentId })
        .populate('book', 'title author isbn coverImage')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Reservation.find({
        student: studentId,
        status: { $in: ['waiting', 'notified'] },
      })
        .populate('book', 'title author isbn availableQuantity shelfNumber')
        .sort({ createdAt: -1 })
        .lean(),
      Fine.find({ student: studentId }).lean(),
    ]);

    const overdueBooks = activeBorrows.filter((b) => b.status === 'overdue');
    const totalPendingFine = fines
      .filter((f) => f.status === 'pending')
      .reduce((sum, f) => sum + f.amount, 0);

    res.json({
      success: true,
      data: {
        stats: {
          currentlyBorrowedCount: activeBorrows.length,
          maxBorrowLimit: env.policy.maxBorrowLimit,
          overdueCount: overdueBooks.length,
          totalPendingFine,
          activeReservationCount: reservations.length,
          totalBorrowedAllTime: await BorrowRecord.countDocuments({
            student: studentId,
          }),
        },
        activeBorrows,
        upcomingDueDates: activeBorrows,
        overdueBooks,
        recentHistory,
        reservations,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getBorrowingReport = async (req, res, next) => {
  try {
    await syncOverdueAndReminders();

    const { startDate, endDate, status } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (startDate || endDate) {
      filter.issueDate = {};
      if (startDate) filter.issueDate.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.issueDate.$lte = end;
      }
    }

    const records = await BorrowRecord.find(filter)
      .populate('book', 'title author isbn shelfNumber')
      .populate('student', 'name email memberId department')
      .populate('issuedBy', 'name')
      .sort({ issueDate: -1 })
      .lean();

    const summary = {
      totalTransactions: records.length,
      issuedCount: records.filter((r) => r.status === 'issued').length,
      returnedCount: records.filter((r) => r.status === 'returned').length,
      overdueCount: records.filter((r) => r.status === 'overdue').length,
      totalFineGenerated: records.reduce((s, r) => s + (r.fineAmount || 0), 0),
    };

    res.json({
      success: true,
      data: records,
      summary,
    });
  } catch (error) {
    next(error);
  }
};

exports.getActivityLogs = async (req, res, next) => {
  try {
    const { entityType, limit = 100 } = req.query;
    const filter = {};
    if (entityType && entityType !== 'all') {
      filter.entityType = entityType;
    }

    const logs = await ActivityLog.find(filter)
      .populate('user', 'name email role memberId')
      .sort({ createdAt: -1 })
      .limit(Math.min(200, Number(limit) || 100))
      .lean();

    res.json({
      success: true,
      data: logs,
    });
  } catch (error) {
    next(error);
  }
};
