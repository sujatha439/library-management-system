const express = require('express');
const router = express.Router();
const {
  getBooks,
  getBookById,
  resolveBookByQR,
  createBook,
  updateBook,
  deleteBook,
} = require('../controllers/bookController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/', getBooks);
router.get('/qr/:code', authorize('admin', 'librarian'), resolveBookByQR);
router.get('/:id', getBookById);
router.post('/', authorize('admin'), createBook);
router.put('/:id', authorize('admin'), updateBook);
router.delete('/:id', authorize('admin'), deleteBook);

module.exports = router;
