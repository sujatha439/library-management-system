const Fine = require('../models/Fine');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const { syncOverdueAndReminders } = require('../services/overdueService');

exports.getFines = async (req, res, next) => {
  try {
    await syncOverdueAndReminders();

    const { status, search } = req.query;
    const filter = {};

    if (req.user.role === 'student') {
      filter.student = req.user._id;
    }

    if (status && status !== 'all') {
      filter.status = status;
    }

    let fines = await Fine.find(filter)
      .populate('student', 'name email memberId department')
      .populate('book', 'title author isbn')
      .populate('borrowRecord', 'issueDate dueDate returnDate status')
      .populate('paidBy', 'name role')
      .sort({ createdAt: -1 })
      .lean();

    if (search) {
      const q = search.toLowerCase();
      fines = fines.filter(
        (f) =>
          f.student?.name?.toLowerCase().includes(q) ||
          f.student?.memberId?.toLowerCase().includes(q) ||
          f.book?.title?.toLowerCase().includes(q) ||
          f.book?.isbn?.toLowerCase().includes(q)
      );
    }

    const summary = fines.reduce(
      (acc, f) => {
        if (f.status === 'pending') acc.pendingAmount += f.amount;
        if (f.status === 'paid') acc.paidAmount += f.amount;
        if (f.status === 'waived') acc.waivedAmount += f.amount;
        return acc;
      },
      { pendingAmount: 0, paidAmount: 0, waivedAmount: 0 }
    );

    res.json({
      success: true,
      data: fines,
      summary,
    });
  } catch (error) {
    next(error);
  }
};

exports.getMyFines = async (req, res, next) => {
  try {
    await syncOverdueAndReminders();

    const fines = await Fine.find({ student: req.user._id })
      .populate('book', 'title author isbn')
      .populate('borrowRecord', 'issueDate dueDate returnDate status')
      .populate('paidBy', 'name')
      .sort({ createdAt: -1 })
      .lean();

    const summary = fines.reduce(
      (acc, f) => {
        if (f.status === 'pending') acc.pendingAmount += f.amount;
        if (f.status === 'paid') acc.paidAmount += f.amount;
        return acc;
      },
      { pendingAmount: 0, paidAmount: 0 }
    );

    res.json({
      success: true,
      data: fines,
      summary,
    });
  } catch (error) {
    next(error);
  }
};

exports.markFinePaid = async (req, res, next) => {
  try {
    const { paymentMethod = 'cash', transactionRef = '', notes = '' } =
      req.body || {};

    const fine = await Fine.findById(req.params.id)
      .populate('student', 'name email')
      .populate('book', 'title');

    if (!fine) {
      return res.status(404).json({ success: false, message: 'Fine record not found.' });
    }

    if (fine.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `This fine is already marked as ${fine.status}.`,
      });
    }

    fine.status = 'paid';
    fine.paidAt = new Date();
    fine.paidBy = req.user._id;
    fine.paymentMethod = ['cash', 'upi', 'card'].includes(paymentMethod)
      ? paymentMethod
      : 'cash';
    fine.transactionRef = transactionRef;
    fine.notes = notes;
    await fine.save();

    await createNotification({
      recipientId: fine.student._id,
      type: 'fine_paid',
      title: 'Fine Payment Confirmed',
      message: `Your fine payment of ₹${fine.amount} for "${fine.book?.title}" via ${fine.paymentMethod.toUpperCase()} has been recorded.`,
      relatedBook: fine.book?._id,
      relatedBorrow: fine.borrowRecord,
    });

    await logActivity({
      userId: req.user._id,
      action: 'FINE_PAID',
      entityType: 'Fine',
      entityId: fine._id,
      description: `Marked fine of ₹${fine.amount} paid for ${fine.student?.name} (${fine.paymentMethod})`,
      metadata: { amount: fine.amount, paymentMethod: fine.paymentMethod, transactionRef },
      req,
    });

    await fine.populate('paidBy', 'name role');

    res.json({
      success: true,
      message: `Fine of ₹${fine.amount} marked as paid.`,
      data: fine,
    });
  } catch (error) {
    next(error);
  }
};

exports.waiveFine = async (req, res, next) => {
  try {
    const { notes = 'Waived by administrator' } = req.body || {};

    const fine = await Fine.findById(req.params.id)
      .populate('student', 'name')
      .populate('book', 'title');

    if (!fine) {
      return res.status(404).json({ success: false, message: 'Fine record not found.' });
    }

    if (fine.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `This fine is already marked as ${fine.status}.`,
      });
    }

    fine.status = 'waived';
    fine.paidAt = new Date();
    fine.paidBy = req.user._id;
    fine.paymentMethod = 'waived';
    fine.notes = notes;
    await fine.save();

    await createNotification({
      recipientId: fine.student._id,
      type: 'fine_paid',
      title: 'Late Fine Waived',
      message: `Your fine of ₹${fine.amount} for "${fine.book?.title}" has been waived. Note: ${notes}`,
      relatedBook: fine.book?._id,
      relatedBorrow: fine.borrowRecord,
      sendEmailAlert: false,
    });

    await logActivity({
      userId: req.user._id,
      action: 'FINE_WAIVED',
      entityType: 'Fine',
      entityId: fine._id,
      description: `Waived fine of ₹${fine.amount} for ${fine.student?.name}`,
      req,
    });

    res.json({
      success: true,
      message: 'Fine waived successfully.',
      data: fine,
    });
  } catch (error) {
    next(error);
  }
};
