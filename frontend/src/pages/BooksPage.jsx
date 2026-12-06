import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  QrCode,
  MapPin,
  CalendarClock,
  BookOpen,
  LayoutGrid,
  List,
  Eye,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import BookCover from '../components/BookCover';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import BookQRModal from '../components/BookQRModal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const EMPTY_BOOK = {
  title: '',
  author: '',
  isbn: '',
  category: '',
  publisher: '',
  publicationYear: new Date().getFullYear(),
  description: '',
  coverImage: '',
  totalQuantity: 1,
  shelfNumber: '',
};

export default function BooksPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'admin';
  const isStudent = user?.role === 'student';

  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [form, setForm] = useState(EMPTY_BOOK);
  const [saving, setSaving] = useState(false);

  const [detailBook, setDetailBook] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [qrBook, setQrBook] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [reservingId, setReservingId] = useState(null);

  const fetchCatalog = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.append('search', search.trim());
      if (categoryFilter !== 'all') params.append('category', categoryFilter);
      if (availabilityFilter !== 'all') params.append('availability', availabilityFilter);
      params.append('sort', sortBy);

      const [booksRes, catsRes] = await Promise.all([
        api.get(`/books?${params.toString()}`),
        api.get('/categories'),
      ]);
      setBooks(booksRes.data.data || []);
      setCategories(catsRes.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load books catalog');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, availabilityFilter, sortBy, toast]);

  useEffect(() => {
    const timer = setTimeout(fetchCatalog, 200);
    return () => clearTimeout(timer);
  }, [fetchCatalog]);

  useEffect(() => {
    const handler = () => fetchCatalog();
    window.addEventListener('slms:refresh', handler);
    return () => window.removeEventListener('slms:refresh', handler);
  }, [fetchCatalog]);

  const openAddModal = () => {
    setEditingBook(null);
    setForm({
      ...EMPTY_BOOK,
      category: categories[0]?._id || '',
    });
    setFormOpen(true);
  };

  const openEditModal = (book) => {
    setEditingBook(book);
    setForm({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      category: book.category?._id || book.category || '',
      publisher: book.publisher,
      publicationYear: book.publicationYear,
      description: book.description || '',
      coverImage: book.coverImage || '',
      totalQuantity: book.totalQuantity,
      shelfNumber: book.shelfNumber,
    });
    setFormOpen(true);
  };

  const handleSaveBook = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingBook) {
        await api.put(`/books/${editingBook._id}`, form);
        toast.success('Book updated successfully');
      } else {
        await api.post('/books', form);
        toast.success('Book added to catalog');
      }
      setFormOpen(false);
      fetchCatalog();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save book');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBook = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/books/${deleteTarget._id}`);
      toast.success(`Deleted "${deleteTarget.title}"`);
      setDeleteTarget(null);
      fetchCatalog();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete book');
    } finally {
      setDeleting(false);
    }
  };

  const openDetails = async (bookId) => {
    setDetailLoading(true);
    setDetailBook({ loading: true });
    try {
      const { data } = await api.get(`/books/${bookId}`);
      setDetailBook(data.data);
    } catch {
      toast.error('Failed to load book details');
      setDetailBook(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleReserve = async (book) => {
    setReservingId(book._id);
    try {
      const { data } = await api.post('/reservations', { bookId: book._id });
      toast.success(data.message);
      if (detailBook?.book?._id === book._id) {
        openDetails(book._id);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not place reservation');
    } finally {
      setReservingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Library Catalog</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Search by title, author, ISBN, shelf number, or filter by category.
          </p>
        </div>
        {isAdmin && (
          <button onClick={openAddModal} className="btn-primary self-start sm:self-auto">
            <Plus className="w-4 h-4" />
            Add New Book
          </button>
        )}
      </div>

      {/* Filters & Search Bar */}
      <div className="card p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, author, ISBN, publisher, or shelf..."
            className="input-field pl-10"
          />
        </div>
        <div className="flex flex-wrap gap-2.5">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input-field w-full sm:w-44"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            className="input-field w-full sm:w-40"
          >
            <option value="all">All Status</option>
            <option value="available">Available Only</option>
            <option value="unavailable">Checked Out (0)</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="input-field w-full sm:w-36"
          >
            <option value="newest">Newest</option>
            <option value="popular">Most Popular</option>
            <option value="title">Title A-Z</option>
            <option value="year">Pub. Year</option>
          </select>

          <div className="flex rounded-lg border border-slate-300 overflow-hidden bg-white">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-2.5 ${
                viewMode === 'grid'
                  ? 'bg-navy-900 text-white'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-2.5 ${
                viewMode === 'table'
                  ? 'bg-navy-900 text-white'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading books catalog..." />
      ) : books.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No books match your filters"
          description="Try clearing your search query or switching category filters."
          action={
            isAdmin && (
              <button onClick={openAddModal} className="btn-primary text-xs">
                <Plus className="w-4 h-4" /> Add Book
              </button>
            )
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {books.map((book) => (
            <div key={book._id} className="card card-hover p-5 flex flex-col justify-between">
              <div className="flex gap-4">
                <BookCover
                  src={book.coverImage}
                  title={book.title}
                  className="w-20 h-28"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className="inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold text-white truncate max-w-[140px]"
                      style={{ backgroundColor: book.category?.color || '#4f46e5' }}
                    >
                      {book.category?.name || 'General'}
                    </span>
                    <StatusBadge
                      status={book.availableQuantity > 0 ? 'available' : 'unavailable'}
                      label={`${book.availableQuantity}/${book.totalQuantity}`}
                    />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base mt-2 line-clamp-2 leading-snug">
                    {book.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 truncate">
                    by {book.author}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                    <span className="font-mono">ISBN: {book.isbn}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-indigo-700">
                      <MapPin className="w-3 h-3" /> {book.shelfNumber}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <button
                  onClick={() => openDetails(book._id)}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  View Details
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setQrBook(book)}
                    className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-navy-900 transition-colors"
                    title="View QR Code"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>

                  {isStudent && book.availableQuantity === 0 && (
                    <button
                      onClick={() => handleReserve(book)}
                      disabled={reservingId === book._id}
                      className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold hover:bg-amber-100 inline-flex items-center gap-1"
                    >
                      <CalendarClock className="w-3.5 h-3.5" />
                      {reservingId === book._id ? 'Reserving...' : 'Reserve'}
                    </button>
                  )}

                  {isAdmin && (
                    <>
                      <button
                        onClick={() => openEditModal(book)}
                        className="p-2 rounded-lg text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                        title="Edit Book"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(book)}
                        className="p-2 rounded-lg text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                        title="Delete Book"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5">Book</th>
                  <th className="py-3 px-5">Category</th>
                  <th className="py-3 px-5">ISBN</th>
                  <th className="py-3 px-5">Shelf</th>
                  <th className="py-3 px-5">Stock</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {books.map((book) => (
                  <tr key={book._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-slate-900">{book.title}</p>
                      <p className="text-xs text-slate-500">
                        {book.author} • {book.publicationYear}
                      </p>
                    </td>
                    <td className="py-3.5 px-5 text-xs font-medium text-slate-700">
                      {book.category?.name}
                    </td>
                    <td className="py-3.5 px-5 text-xs font-mono text-slate-600">
                      {book.isbn}
                    </td>
                    <td className="py-3.5 px-5 text-xs font-semibold text-indigo-700">
                      {book.shelfNumber}
                    </td>
                    <td className="py-3.5 px-5">
                      <StatusBadge
                        status={book.availableQuantity > 0 ? 'available' : 'unavailable'}
                        label={`${book.availableQuantity} / ${book.totalQuantity}`}
                      />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openDetails(book._id)}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                          title="Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setQrBook(book)}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                          title="QR Code"
                        >
                          <QrCode className="w-4 h-4" />
                        </button>
                        {isStudent && book.availableQuantity === 0 && (
                          <button
                            onClick={() => handleReserve(book)}
                            className="px-2.5 py-1 rounded bg-amber-50 text-amber-700 text-xs font-semibold hover:bg-amber-100"
                          >
                            Reserve
                          </button>
                        )}
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => openEditModal(book)}
                              className="p-1.5 rounded-lg text-slate-600 hover:bg-indigo-50 hover:text-indigo-600"
                              title="Edit"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(book)}
                              className="p-1.5 rounded-lg text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Book Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingBook ? 'Edit Book' : 'Add New Book'}
        subtitle="Provide accurate ISBN and shelf details for catalog indexing"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveBook} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label-text">Book Title *</label>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">Author *</label>
              <input
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">ISBN *</label>
              <input
                value={form.isbn}
                onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                placeholder="978-0132350884"
                className="input-field font-mono"
                required
              />
            </div>
            <div>
              <label className="label-text">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-field"
                required
              >
                <option value="">Select category...</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Publisher *</label>
              <input
                value={form.publisher}
                onChange={(e) => setForm({ ...form, publisher: e.target.value })}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">Publication Year *</label>
              <input
                type="number"
                min="1000"
                max="2100"
                value={form.publicationYear}
                onChange={(e) =>
                  setForm({ ...form, publicationYear: e.target.value })
                }
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">Total Quantity *</label>
              <input
                type="number"
                min="1"
                value={form.totalQuantity}
                onChange={(e) =>
                  setForm({ ...form, totalQuantity: e.target.value })
                }
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-text">Shelf Number *</label>
              <input
                value={form.shelfNumber}
                onChange={(e) => setForm({ ...form, shelfNumber: e.target.value })}
                placeholder="e.g. CS-A12"
                className="input-field uppercase"
                required
              />
            </div>
            <div>
              <label className="label-text">Cover Image URL</label>
              <input
                value={form.coverImage}
                onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
                placeholder="https://..."
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving
                ? 'Saving...'
                : editingBook
                ? 'Save Changes'
                : 'Add Book'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Book Details Modal */}
      <Modal
        isOpen={Boolean(detailBook)}
        onClose={() => setDetailBook(null)}
        title="Book Details"
        maxWidth="max-w-2xl"
      >
        {detailLoading || detailBook?.loading ? (
          <LoadingSpinner label="Fetching book details..." />
        ) : (
          detailBook?.book && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row gap-5">
                <BookCover
                  src={detailBook.book.coverImage}
                  title={detailBook.book.title}
                  className="w-28 h-40"
                />
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-xs font-semibold text-white"
                      style={{
                        backgroundColor: detailBook.book.category?.color || '#4f46e5',
                      }}
                    >
                      {detailBook.book.category?.name}
                    </span>
                    <StatusBadge
                      status={
                        detailBook.book.availableQuantity > 0
                          ? 'available'
                          : 'unavailable'
                      }
                      label={`${detailBook.book.availableQuantity} of ${detailBook.book.totalQuantity} available`}
                    />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">
                    {detailBook.book.title}
                  </h3>
                  <p className="text-sm text-slate-600">
                    Author: <span className="font-semibold">{detailBook.book.author}</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-1">
                    <p>
                      <span className="text-slate-400">ISBN:</span>{' '}
                      <span className="font-mono font-medium">{detailBook.book.isbn}</span>
                    </p>
                    <p>
                      <span className="text-slate-400">Shelf:</span>{' '}
                      <span className="font-semibold text-indigo-700">
                        {detailBook.book.shelfNumber}
                      </span>
                    </p>
                    <p>
                      <span className="text-slate-400">Publisher:</span>{' '}
                      {detailBook.book.publisher}
                    </p>
                    <p>
                      <span className="text-slate-400">Year:</span>{' '}
                      {detailBook.book.publicationYear}
                    </p>
                  </div>
                </div>
              </div>

              {detailBook.book.description && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    Synopsis
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {detailBook.book.description}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center gap-3">
                  {detailBook.qrDataUrl && (
                    <img
                      src={detailBook.qrDataUrl}
                      alt="Book QR Code"
                      className="w-16 h-16 rounded-lg border border-slate-200"
                    />
                  )}
                  <div>
                    <p className="text-xs font-bold text-slate-800">Unique Book QR</p>
                    <p className="text-xs font-mono text-slate-500">
                      {detailBook.book.qrCode}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Waiting queue: {detailBook.waitingCount || 0} student(s)
                    </p>
                  </div>
                </div>

                {isStudent && (
                  <div>
                    {detailBook.studentContext?.hasActiveBorrow ? (
                      <StatusBadge status="issued" label="Currently Borrowed by You" />
                    ) : detailBook.studentContext?.activeReservation ? (
                      <StatusBadge
                        status={detailBook.studentContext.activeReservation.status}
                        label={`Reserved (${detailBook.studentContext.activeReservation.status})`}
                      />
                    ) : detailBook.book.availableQuantity === 0 ? (
                      <button
                        onClick={() => handleReserve(detailBook.book)}
                        disabled={reservingId === detailBook.book._id}
                        className="btn-primary text-xs"
                      >
                        <CalendarClock className="w-4 h-4" />
                        Join Reservation Queue
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg">
                        Available at Shelf {detailBook.book.shelfNumber}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          )
        )}
      </Modal>

      <BookQRModal
        isOpen={Boolean(qrBook)}
        onClose={() => setQrBook(null)}
        book={qrBook}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteBook}
        loading={deleting}
        title="Delete Book"
        message={`Are you sure you want to delete "${deleteTarget?.title}" from the catalog? This action cannot be undone.`}
        confirmText="Delete Book"
      />
    </div>
  );
}
