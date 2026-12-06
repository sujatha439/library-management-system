const BorrowRecord = require('../models/BorrowRecord');
const Fine = require('../models/Fine');
const env = require('../config/env');
const { createNotification } = require('./notificationService');

const MS_PER_DAY = 1000 * 60 * 60 * 24;

const calculateDaysLate = (dueDate, compareDate = new Date()) => {
  const diff = compareDate.getTime() - new Date(dueDate).getTime();
  if (diff <= 0) return 0;
  return Math.max(1, Math.ceil(diff / MS_PER_DAY));
};

const syncOverdueAndReminders = async () => {
  const now = new Date();
  const rate = env.policy.finePerDay;

  const activeRecords = await BorrowRecord.find({
    status: { $in: ['issued', 'overdue'] },
  }).populate('book', 'title');

  let updatedOverdueCount = 0;
  let remindersSentCount = 0;

  for (const record of activeRecords) {
    const dueTime = new Date(record.dueDate).getTime();
    const daysRemaining = (dueTime - now.getTime()) / MS_PER_DAY;

    if (now.getTime() > dueTime) {
      const daysOverdue = calculateDaysLate(record.dueDate, now);
      const fineAmount = daysOverdue * rate;

      record.status = 'overdue';
      record.fineAmount = fineAmount;

      let fine = await Fine.findOne({ borrowRecord: record._id });
      if (!fine) {
        fine = await Fine.create({
          borrowRecord: record._id,
          student: record.student,
          book: record.book?._id || record.book,
          daysOverdue,
          ratePerDay: rate,
          amount: fineAmount,
          status: 'pending',
        });
      } else if (fine.status === 'pending') {
        fine.daysOverdue = daysOverdue;
        fine.amount = fineAmount;
        await fine.save();
      }

      if (!record.overdueNotified) {
        const bookTitle = record.book?.title || 'your borrowed book';
        await createNotification({
          recipientId: record.student,
          type: 'overdue',
          title: 'Overdue Book Alert',
          message: `"${bookTitle}" is overdue by ${daysOverdue} day(s). Current late fee: ₹${fineAmount} (₹${rate}/day). Please return it as soon as possible.`,
          relatedBook: record.book?._id || record.book,
          relatedBorrow: record._id,
        });
        await createNotification({
          recipientId: record.student,
          type: 'fine_created',
          title: 'Late Fine Accruing',
          message: `A late fine of ₹${fineAmount} has been recorded for overdue book "${bookTitle}".`,
          relatedBook: record.book?._id || record.book,
          relatedBorrow: record._id,
          sendEmailAlert: false,
        });
        record.overdueNotified = true;
      }

      await record.save();
      updatedOverdueCount += 1;
    } else if (daysRemaining <= 2 && !record.dueReminderSent) {
      const bookTitle = record.book?.title || 'your borrowed book';
      const formattedDue = new Date(record.dueDate).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      await createNotification({
        recipientId: record.student,
        type: 'due_reminder',
        title: 'Upcoming Return Deadline',
        message: `Reminder: "${bookTitle}" is due on ${formattedDue}. Return on time to avoid a ₹${rate}/day late fee.`,
        relatedBook: record.book?._id || record.book,
        relatedBorrow: record._id,
      });
      record.dueReminderSent = true;
      await record.save();
      remindersSentCount += 1;
    }
  }

  return { updatedOverdueCount, remindersSentCount };
};

module.exports = { calculateDaysLate, syncOverdueAndReminders };
