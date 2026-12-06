const express = require('express');
const router = express.Router();
const {
  issueBook,
  returnBook,
  qrBorrowAction,
  getBorrows,
  getMyBorrows,
  syncOverdue,
} = require('../controllers/borrowController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/my', authorize('student'), getMyBorrows);
router.get('/', authorize('admin', 'librarian'), getBorrows);
router.post('/issue', authorize('admin', 'librarian'), issueBook);
router.post('/return/:id', authorize('admin', 'librarian'), returnBook);
router.post('/qr-action', authorize('admin', 'librarian'), qrBorrowAction);
router.post('/sync-overdue', authorize('admin', 'librarian'), syncOverdue);

module.exports = router;
