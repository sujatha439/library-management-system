import { useState } from 'react';
import { BookOpen } from 'lucide-react';

export default function BookCover({ src, title, className = 'w-14 h-20' }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} rounded-lg bg-gradient-to-br from-navy-800 to-indigo-700 text-white flex flex-col items-center justify-center p-2 text-center shadow-sm shrink-0`}
      >
        <BookOpen className="w-5 h-5 opacity-80 mb-1" />
        <span className="text-[10px] font-semibold leading-tight line-clamp-2 opacity-90">
          {title}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={title}
      onError={() => setFailed(true)}
      className={`${className} object-cover rounded-lg border border-slate-200 shadow-sm shrink-0 bg-slate-100`}
    />
  );
}
