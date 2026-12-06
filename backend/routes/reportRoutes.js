const express = require('express');
const router = express.Router();
const {
  getAdminDashboard,
  getLibrarianDashboard,
  getStudentDashboard,
  getBorrowingReport,
  getActivityLogs,
} = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/admin-dashboard', authorize('admin'), getAdminDashboard);
router.get('/librarian-dashboard', authorize('librarian', 'admin'), getLibrarianDashboard);
router.get('/student-dashboard', authorize('student'), getStudentDashboard);
router.get('/borrowing', authorize('admin', 'librarian'), getBorrowingReport);
router.get('/activity-logs', authorize('admin'), getActivityLogs);

module.exports = router;
