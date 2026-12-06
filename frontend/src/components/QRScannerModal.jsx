import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  QrCode,
  Camera,
  Upload,
  Search,
  ArrowRightLeft,
  CheckCircle2,
  MapPin,
  UserCheck,
  XCircle,
} from 'lucide-react';
import Modal from './Modal';
import StatusBadge from './StatusBadge';
import BookCover from './BookCover';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function QRScannerModal({ isOpen, onClose, onActionComplete }) {
  const toast = useToast();
  const [scanMode, setScanMode] = useState('manual'); // 'manual' | 'camera'
  const [codeInput, setCodeInput] = useState('');
  const [resolving, setResolving] = useState(false);
  const [resolved, setResolved] = useState(null);
  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const scannerRef = useRef(null);
  const fileInputRef = useRef(null);

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
      } catch {
        // ignore cleanup error
      }
      scannerRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setResolved(null);
      setCodeInput('');
      setSelectedStudentId('');
      setCameraError('');
      setScanMode('manual');
      return;
    }

    api
      .get('/users?role=student&isActive=true')
      .then(({ data }) => setStudents(data.data || []))
      .catch(() => {});
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || scanMode !== 'camera') {
      stopCamera();
      return;
    }

    let cancelled = false;
    const startCamera = async () => {
      setCameraError('');
      try {
        const html5Qr = new Html5Qrcode('slms-qr-reader');
        scannerRef.current = html5Qr;
        await html5Qr.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          async (decodedText) => {
            if (cancelled) return;
            setCodeInput(decodedText);
            await stopCamera();
            setScanMode('manual');
            resolveCode(decodedText);
          },
          () => {}
        );
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err?.message ||
              'Camera access unavailable. You can upload a QR image or enter the QR code / ISBN below.'
          );
        }
      }
    };

    const timer = setTimeout(startCamera, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      stopCamera();
    };
  }, [isOpen, scanMode]);

  const resolveCode = async (rawCode) => {
    const code = (rawCode ?? codeInput).trim();
    if (!code) {
      toast.warning('Enter or scan a QR code or ISBN');
      return;
    }
    setResolving(true);
    try {
      const { data } = await api.get(`/books/qr/${encodeURIComponent(code)}`);
      setResolved(data.data);
      toast.success(`Resolved "${data.data.book.title}"`);
    } catch (err) {
      setResolved(null);
      toast.error(err.response?.data?.message || 'Book not found for this QR code');
    } finally {
      setResolving(false);
    }
  };

  const handleFileScan = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const html5Qr = new Html5Qrcode('slms-qr-file-temp');
      const decodedText = await html5Qr.scanFile(file, true);
      html5Qr.clear();
      setCodeInput(decodedText);
      await resolveCode(decodedText);
    } catch {
      toast.error('Could not decode a valid QR code from that image file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleQuickIssue = async () => {
    if (!resolved?.book || !selectedStudentId) {
      toast.warning('Please select a student to issue this book');
      return;
    }
    setActionLoading(true);
    try {
      const { data } = await api.post('/borrow/qr-action', {
        qrCode: resolved.book.qrCode,
        action: 'issue',
        studentId: selectedStudentId,
      });
      toast.success(data.message);
      setSelectedStudentId('');
      await resolveCode(resolved.book.qrCode);
      onActionComplete?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to issue book');
    } finally {
      setActionLoading(false);
    }
  };

  const handleQuickReturn = async (borrowRecordId) => {
    if (!resolved?.book) return;
    setActionLoading(true);
    try {
      const { data } = await api.post('/borrow/qr-action', {
        qrCode: resolved.book.qrCode,
        action: 'return',
        borrowRecordId,
      });
      toast.success(data.message);
      await resolveCode(resolved.book.qrCode);
      onActionComplete?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to return book');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="QR Code Book Scanner"
      subtitle="Scan via webcam, upload a QR PNG, or enter a QR token / ISBN"
      maxWidth="max-w-2xl"
    >
      <div id="slms-qr-file-temp" className="hidden" />

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <button
          type="button"
          onClick={() => setScanMode('manual')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
            scanMode === 'manual'
              ? 'bg-navy-900 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <QrCode className="w-4 h-4" />
          Lookup / Token
        </button>
        <button
          type="button"
          onClick={() => setScanMode('camera')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
            scanMode === 'camera'
              ? 'bg-navy-900 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Camera className="w-4 h-4" />
          Live Camera
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors"
        >
          <Upload className="w-4 h-4" />
          Scan QR Image
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileScan}
          className="hidden"
        />
      </div>

      {scanMode === 'camera' && (
        <div className="mb-5">
          <div
            id="slms-qr-reader"
            className="w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-950 min-h-[240px]"
          />
          {cameraError && (
            <div className="mt-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
              <XCircle className="w-4 h-4 shrink-0" />
              <span>{cameraError}</span>
            </div>
          )}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          resolveCode();
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="e.g. SLMS-BOOK-CLEANCODE01 or ISBN 978-0132350884"
            className="input-field pl-10 font-mono text-xs"
          />
        </div>
        <button type="submit" disabled={resolving} className="btn-primary">
          {resolving ? 'Scanning...' : 'Resolve'}
        </button>
      </form>

      {resolved?.book && (
        <div className="mt-6 space-y-5 border-t border-slate-100 pt-5">
          <div className="flex items-start gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <BookCover
              src={resolved.book.coverImage}
              title={resolved.book.title}
              className="w-16 h-24"
            />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  status={
                    resolved.book.availableQuantity > 0
                      ? 'available'
                      : 'unavailable'
                  }
                  label={`${resolved.book.availableQuantity} / ${resolved.book.totalQuantity} Available`}
                />
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                  Shelf {resolved.book.shelfNumber}
                </span>
              </div>
              <h4 className="text-base font-bold text-slate-900 mt-1.5">
                {resolved.book.title}
              </h4>
              <p className="text-xs text-slate-500">
                {resolved.book.author} • ISBN: {resolved.book.isbn}
              </p>
              <p className="text-xs font-mono text-indigo-700 mt-1">
                QR: {resolved.book.qrCode}
              </p>
            </div>
          </div>

          {/* Issue via QR */}
          <div className="p-4 rounded-xl border border-indigo-100 bg-indigo-50/40">
            <h5 className="text-xs font-bold uppercase tracking-wider text-navy-900 mb-2.5 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-indigo-600" />
              Quick Issue via QR
            </h5>
            {resolved.book.availableQuantity > 0 ? (
              <div className="flex flex-col sm:flex-row gap-2.5">
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="input-field flex-1"
                >
                  <option value="">Select student to issue...</option>
                  {students.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.memberId}) — {s.activeBorrowCount || 0}/3 borrowed
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleQuickIssue}
                  disabled={actionLoading || !selectedStudentId}
                  className="btn-primary shrink-0"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                  Issue Book
                </button>
              </div>
            ) : (
              <p className="text-xs text-amber-700 font-medium">
                All copies are currently issued. Accept a return below to make a copy available.
              </p>
            )}
          </div>

          {/* Return via QR */}
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2.5">
              Active Borrowers ({resolved.activeBorrows.length})
            </h5>
            {resolved.activeBorrows.length === 0 ? (
              <p className="text-xs text-slate-500 italic">
                No active borrow records for this book.
              </p>
            ) : (
              <div className="space-y-2">
                {resolved.activeBorrows.map((b) => (
                  <div
                    key={b._id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {b.student?.name}{' '}
                        <span className="text-xs font-mono text-slate-500">
                          ({b.student?.memberId})
                        </span>
                      </p>
                      <p className="text-xs text-slate-500">
                        Due:{' '}
                        {new Date(b.dueDate).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}{' '}
                        • <StatusBadge status={b.status} />
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleQuickReturn(b._id)}
                      disabled={actionLoading}
                      className="btn-navy text-xs py-2 px-3"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Accept Return
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
