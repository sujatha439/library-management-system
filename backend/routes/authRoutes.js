const express = require('express');
const router = express.Router();
const {
  getAuthStatus,
  setupFirstAdmin,
  registerStudent,
  login,
  getMe,
  updateProfile,
  changePassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.get('/status', getAuthStatus);
router.post('/setup-admin', setupFirstAdmin);
router.post('/register', registerStudent);
router.post('/login', login);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/change-password', protect, changePassword);

module.exports = router;
