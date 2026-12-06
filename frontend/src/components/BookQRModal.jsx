import { useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Download, Copy, MapPin, BookOpen } from 'lucide-react';
import Modal from './Modal';
import { useToast } from '../context/ToastContext';

export default function BookQRModal({ isOpen, onClose, book }) {
  const qrRef = useRef(null);
  const toast = useToast();

  if (!book) return null;

  const handleDownload = () => {
    const canvas = qrRef.current?.querySelector('canvas');
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${book.isbn || 'book'}-qr.png`;
    a.click();
    toast.success('QR code label downloaded');
  };

  const handleCopyToken = async () => {
    try {
      await navigator.clipboard.writeText(book.qrCode);
      toast.success('QR code token copied to clipboard');
    } catch {
      toast.info(`QR Token: ${book.qrCode}`);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Book QR Code Label"
      subtitle="Scan with the Smart Library QR Scanner for instant issue or return"
      maxWidth="max-w-md"
    >
      <div className="flex flex-col items-center text-center">
        <div
          ref={qrRef}
          className="p-5 bg-white rounded-2xl border-2 border-slate-200 shadow-sm"
        >
          <QRCodeCanvas
            value={book.qrCode || book.isbn}
            size={200}
            bgColor="#ffffff"
            fgColor="#0f1b36"
            level="H"
            includeMargin
          />
        </div>

        <div className="mt-4 space-y-1">
          <h4 className="font-bold text-slate-900 text-base">{book.title}</h4>
          <p className="text-xs text-slate-500">by {book.author}</p>
          <div className="flex items-center justify-center gap-3 pt-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 font-mono">
              <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
              {book.isbn}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 font-semibold">
              <MapPin className="w-3.5 h-3.5" />
              Shelf {book.shelfNumber}
            </span>
          </div>
        </div>

        <div className="w-full mt-4 p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
          <code className="text-xs font-mono text-slate-700 truncate">
            {book.qrCode}
          </code>
          <button
            type="button"
            onClick={handleCopyToken}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1 shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy
          </button>
        </div>

        <div className="flex items-center gap-3 w-full mt-5">
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary flex-1"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="btn-primary flex-1"
          >
            <Download className="w-4 h-4" />
            Download PNG
          </button>
        </div>
      </div>
    </Modal>
  );
}
