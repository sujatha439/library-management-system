const mongoose = require('mongoose');

const fineSchema = new mongoose.Schema(
  {
    borrowRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BorrowRecord',
      required: true,
      unique: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
    },
    daysOverdue: {
      type: Number,
      required: true,
      min: 1,
    },
    ratePerDay: {
      type: Number,
      default: 5,
      min: 1,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'waived'],
      default: 'pending',
    },
    paidAt: {
      type: Date,
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'upi', 'card', 'waived', null],
      default: null,
    },
    transactionRef: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

fineSchema.index({ student: 1, status: 1 });
fineSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Fine', fineSchema);
