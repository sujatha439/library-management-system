const express = require('express');
const router = express.Router();
const {
  createReservation,
  getReservations,
  getMyReservations,
  cancelReservation,
  notifyReservation,
  fulfillReservation,
} = require('../controllers/reservationController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/my', authorize('student'), getMyReservations);
router.get('/', getReservations);
router.post('/', authorize('student'), createReservation);
router.patch('/:id/cancel', cancelReservation);
router.patch('/:id/notify', authorize('admin', 'librarian'), notifyReservation);
router.patch('/:id/fulfill', authorize('admin', 'librarian'), fulfillReservation);

module.exports = router;
