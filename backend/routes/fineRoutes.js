const express = require('express');
const router = express.Router();
const {
  getFines,
  getMyFines,
  markFinePaid,
  waiveFine,
} = require('../controllers/fineController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/my', authorize('student'), getMyFines);
router.get('/', getFines);
router.patch('/:id/pay', authorize('admin', 'librarian'), markFinePaid);
router.patch('/:id/waive', authorize('admin'), waiveFine);

module.exports = router;
