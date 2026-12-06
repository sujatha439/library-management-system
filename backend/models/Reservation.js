const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema(
  {
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['waiting', 'notified', 'fulfilled', 'cancelled', 'expired'],
      default: 'waiting',
    },
    notifiedAt: {
      type: Date,
    },
    expiresAt: {
      type: Date,
    },
    fulfilledAt: {
      type: Date,
    },
    cancelledAt: {
      type: Date,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

reservationSchema.index({ book: 1, status: 1, createdAt: 1 });
reservationSchema.index({ student: 1, status: 1 });

module.exports = mongoose.model('Reservation', reservationSchema);
