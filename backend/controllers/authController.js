const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const { logActivity } = require('../services/activityService');

const generateToken = (user) => {
  return jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
};

const formatUserResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  memberId: user.memberId,
  department: user.department,
  semester: user.semester,
  phone: user.phone,
  isActive: user.isActive,
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt,
});

exports.getAuthStatus = async (req, res, next) => {
  try {
    const adminCount = await User.countDocuments({ role: 'admin' });
    res.json({
      success: true,
      data: {
        hasAdmin: adminCount > 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.setupFirstAdmin = async (req, res, next) => {
  try {
    const existingAdmin = await User.countDocuments({ role: 'admin' });
    if (existingAdmin > 0) {
      return res.status(403).json({
        success: false,
        message: 'Initial admin setup is already completed.',
      });
    }

    const { name, email, password, setupKey, department, phone } = req.body;
    if (!setupKey || setupKey !== env.adminSetupKey) {
      return res.status(403).json({
        success: false,
        message: 'Invalid admin setup key.',
      });
    }

    if (!name || !email || !password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Name, valid email, and password (min 6 chars) are required.',
      });
    }

    const admin = await User.create({
      name,
      email,
      password,
      role: 'admin',
      department: department || 'Administration',
      phone: phone || '',
    });

    await logActivity({
      userId: admin._id,
      action: 'ADMIN_SETUP',
      entityType: 'Auth',
      entityId: admin._id,
      description: `First admin account created (${admin.email})`,
      req,
    });

    const token = generateToken(admin);
    res.status(201).json({
      success: true,
      message: 'First admin account created successfully.',
      data: {
        token,
        user: formatUserResponse(admin),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.registerStudent = async (req, res, next) => {
  try {
    const { name, email, password, memberId, department, semester, phone } =
      req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: 'student',
      memberId: memberId || undefined,
      department: department || 'Computer Science',
      semester: semester || '1st Semester',
      phone: phone || '',
    });

    await logActivity({
      userId: user._id,
      action: 'STUDENT_REGISTERED',
      entityType: 'User',
      entityId: user._id,
      description: `Student registered: ${user.name} (${user.memberId})`,
      req,
    });

    const token = generateToken(user);
    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      data: {
        token,
        user: formatUserResponse(user),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password, expectedRole } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select(
      '+password'
    );

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact the administrator.',
      });
    }

    if (expectedRole && user.role !== expectedRole) {
      return res.status(403).json({
        success: false,
        message: `This portal is for ${expectedRole}s. Please use the ${user.role} login portal.`,
      });
    }

    user.lastLoginAt = new Date();
    await user.save();

    await logActivity({
      userId: user._id,
      action: 'USER_LOGIN',
      entityType: 'Auth',
      entityId: user._id,
      description: `${user.role} logged in: ${user.email}`,
      req,
    });

    const token = generateToken(user);
    res.json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        user: formatUserResponse(user),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    res.json({
      success: true,
      data: {
        user: formatUserResponse(req.user),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, department, semester, phone } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (name !== undefined) user.name = name;
    if (department !== undefined) user.department = department;
    if (semester !== undefined) user.semester = semester;
    if (phone !== undefined) user.phone = phone;

    await user.save();

    await logActivity({
      userId: user._id,
      action: 'PROFILE_UPDATED',
      entityType: 'User',
      entityId: user._id,
      description: `${user.name} updated their profile`,
      req,
    });

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: {
        user: formatUserResponse(user),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.comparePassword(currentPassword))) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    user.password = newPassword;
    await user.save();

    await logActivity({
      userId: user._id,
      action: 'PASSWORD_CHANGED',
      entityType: 'Auth',
      entityId: user._id,
      description: `${user.email} changed their password`,
      req,
    });

    res.json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (error) {
    next(error);
  }
};
