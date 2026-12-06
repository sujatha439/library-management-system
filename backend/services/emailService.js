const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;

const getTransporter = () => {
  if (!env.email.enabled || !env.email.host || !env.email.user || !env.email.pass) {
    return null;
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.email.host,
      port: env.email.port,
      secure: env.email.secure,
      auth: {
        user: env.email.user,
        pass: env.email.pass,
      },
    });
  }
  return transporter;
};

const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const client = getTransporter();
    if (!client) {
      return { sent: false, reason: 'SMTP not enabled or configured' };
    }

    const info = await client.sendMail({
      from: env.email.from,
      to,
      subject,
      text: text || subject,
      html: html || `<p>${text || subject}</p>`,
    });

    return { sent: true, messageId: info.messageId };
  } catch (error) {
    console.warn(`Email delivery skipped/failed for ${to}: ${error.message}`);
    return { sent: false, reason: error.message };
  }
};

module.exports = { sendEmail };
