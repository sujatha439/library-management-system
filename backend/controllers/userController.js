const User = require('../models/User');
const BorrowRecord = require('../models/BorrowRecord');
const Fine = require('../models/Fine');
const { logActivity } = require('../services/activityService');

exports.getUsers = async (req, res, next) => {
  try {
    const { role, search, isActive } = req.query;
    const filter = {};

    if (req.user.role === 'librarian') {
      filter.role = 'student';
    } else if (role && ['admin', 'librarian', 'student'].includes(role)) {
      filter.role = role;
    }

    if (isActive !== undefined && isActive !== '') {
      filter.isActive = isActive === 'true';
    }

    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { memberId: regex },
        { department: regex },
      ];
    }

    const users = await User.find(filter).sort({ createdAt: -1 }).lean();

    const userIds = users.map((u) => u._id);
    const activeBorrows = await BorrowRecord.aggregate([
      {
        $match: {
          student: { $in: userIds },
          status: { $in: ['issued', 'overdue'] },
        },
      },
      { $group: { _id: '$student', count: { $sum: 1 } } },
    ]);

    const pendingFines = await Fine.aggregate([
      {
        $match: {
          student: { $in: userIds },
          status: 'pending',
        },
      },
      { $group: { _id: '$student', total: { $sum: '$amount' } } },
    ]);

    const borrowMap = new Map(activeBorrows.map((b) => [String(b._id), b.count]));
    const fineMap = new Map(pendingFines.map((f) => [String(f._id), f.total]));

    const enriched = users.map((u) => ({
      ...u,
      activeBorrowCount: borrowMap.get(String(u._id)) || 0,
      pendingFineTotal: fineMap.get(String(u._id)) || 0,
    }));

    res.json({
      success: true,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
};

exports.createUser = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role,
      memberId,
      department,
      semester,
      phone,
      isActive,
    } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, password, and role are required.',
      });
    }

    if (!['admin', 'librarian', 'student'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user role specified.',
      });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email already exists.',
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      role,
      memberId: memberId || undefined,
      department: department || (role === 'librarian' ? 'Library Operations' : 'General'),
      semester: semester || '',
      phone: phone || '',
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    await logActivity({
      userId: req.user._id,
      action: 'USER_CREATED',
      entityType: 'User',
      entityId: user._id,
      description: `Created ${user.role} account for ${user.name} (${user.email})`,
      req,
    });

    const userObj = user.toObject();
    delete userObj.password;

    res.status(201).json({
      success: true,
      message: `${role.charAt(0).toUpperCase() + role.slice(1)} account created successfully.`,
      data: userObj,
    });
  } catch (error) {
    next(error);
  }
};

exports.getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).lean();
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const [borrows, fines] = await Promise.all([
      BorrowRecord.find({ student: user._id })
        .populate('book', 'title author isbn shelfNumber')
        .sort({ createdAt: -1 })
        .limit(20),
      Fine.find({ student: user._id })
        .populate('book', 'title isbn')
        .sort({ createdAt: -1 }),
    ]);

    res.json({
      success: true,
      data: { user, borrows, fines },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const { name, email, role, memberId, department, semester, phone, isActive, password } =
      req.body;

    const user = await User.findById(req.params.id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (String(user._id) === String(req.user._id) && isActive === false) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own account.',
      });
    }

    if (name !== undefined) user.name = name;
    if (email !== undefined) user.email = email;
    if (role !== undefined && ['admin', 'librarian', 'student'].includes(role)) {
      user.role = role;
    }
    if (memberId !== undefined && memberId !== '') user.memberId = memberId;
    if (department !== undefined) user.department = department;
    if (semester !== undefined) user.semester = semester;
    if (phone !== undefined) user.phone = phone;
    if (isActive !== undefined) user.isActive = Boolean(isActive);
    if (password && password.length >= 6) user.password = password;

    await user.save();

    await logActivity({
      userId: req.user._id,
      action: 'USER_UPDATED',
      entityType: 'User',
      entityId: user._id,
      description: `Updated user ${user.name} (${user.role})`,
      req,
    });

    const userObj = user.toObject();
    delete userObj.password;

    res.json({
      success: true,
      message: 'User updated successfully.',
      data: userObj,
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (String(user._id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account.',
      });
    }

    const activeBorrows = await BorrowRecord.countDocuments({
      student: user._id,
      status: { $in: ['issued', 'overdue'] },
    });

    if (activeBorrows > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete user with ${activeBorrows} active borrowed book(s). Return them first.`,
      });
    }

    await User.findByIdAndDelete(user._id);

    await logActivity({
      userId: req.user._id,
      action: 'USER_DELETED',
      entityType: 'User',
      entityId: user._id,
      description: `Deleted ${user.role} account: ${user.name} (${user.email})`,
      req,
    });

    res.json({
      success: true,
      message: 'User deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};
