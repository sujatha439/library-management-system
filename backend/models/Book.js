const mongoose = require('mongoose');
const crypto = require('crypto');

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Book title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    author: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
      maxlength: [150, 'Author cannot exceed 150 characters'],
    },
    isbn: {
      type: String,
      required: [true, 'ISBN is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    publisher: {
      type: String,
      required: [true, 'Publisher is required'],
      trim: true,
      maxlength: [120, 'Publisher cannot exceed 120 characters'],
    },
    publicationYear: {
      type: Number,
      required: [true, 'Publication year is required'],
      min: [1000, 'Invalid publication year'],
      max: [2100, 'Invalid publication year'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    coverImage: {
      type: String,
      trim: true,
      default: '',
    },
    totalQuantity: {
      type: Number,
      required: [true, 'Total quantity is required'],
      min: [1, 'Total quantity must be at least 1'],
    },
    availableQuantity: {
      type: Number,
      required: [true, 'Available quantity is required'],
      min: [0, 'Available quantity cannot be negative'],
    },
    shelfNumber: {
      type: String,
      required: [true, 'Shelf number is required'],
      trim: true,
      uppercase: true,
    },
    qrCode: {
      type: String,
      unique: true,
      required: true,
      trim: true,
    },
    borrowCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

bookSchema.pre('validate', function (next) {
  if (!this.qrCode) {
    const token = crypto.randomBytes(5).toString('hex').toUpperCase();
    this.qrCode = `SLMS-BOOK-${token}`;
  }
  if (this.availableQuantity === undefined || this.availableQuantity === null) {
    this.availableQuantity = this.totalQuantity;
  }
  if (this.availableQuantity > this.totalQuantity) {
    return next(new Error('Available quantity cannot exceed total quantity'));
  }
  next();
});

bookSchema.index({ title: 'text', author: 'text', isbn: 'text', publisher: 'text' });
bookSchema.index({ category: 1 });

module.exports = mongoose.model('Book', bookSchema);
