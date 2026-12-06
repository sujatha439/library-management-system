const ActivityLog = require('../models/ActivityLog');

const logActivity = async ({
  userId = null,
  action,
  entityType,
  entityId = null,
  description,
  metadata = {},
  req = null,
}) => {
  try {
    const ipAddress = req
      ? req.headers['x-forwarded-for'] || req.socket?.remoteAddress || ''
      : '';

    await ActivityLog.create({
      user: userId,
      action,
      entityType,
      entityId,
      description,
      metadata,
      ipAddress,
    });
  } catch (error) {
    console.error('Activity log write error:', error.message);
  }
};

module.exports = { logActivity };
