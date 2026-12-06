const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendEmail } = require('./emailService');

const createNotification = async ({
  recipientId,
  type = 'system',
  title,
  message,
  relatedBook = null,
  relatedBorrow = null,
  sendEmailAlert = true,
}) => {
  try {
    const recipient = await User.findById(recipientId).select('email name');
    if (!recipient) return null;

    let emailSent = false;
    if (sendEmailAlert && recipient.email) {
      const result = await sendEmail({
        to: recipient.email,
        subject: `[Smart Library] ${title}`,
        text: `Hello ${recipient.name},\n\n${message}\n\nRegards,\nSmart Library Management System`,
        html: `
          <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
            <h2 style="color: #0f1b36; margin-top: 0;">${title}</h2>
            <p style="color: #334155; line-height: 1.6;">Hello ${recipient.name},</p>
            <p style="color: #334155; line-height: 1.6;">${message}</p>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
            <p style="color: #64748b; font-size: 12px;">Smart Library Management System Notification</p>
          </div>
        `,
      });
      emailSent = Boolean(result.sent);
    }

    const notification = await Notification.create({
      recipient: recipientId,
      type,
      title,
      message,
      relatedBook,
      relatedBorrow,
      emailSent,
    });

    return notification;
  } catch (error) {
    console.error('Notification creation error:', error.message);
    return null;
  }
};

module.exports = { createNotification };
