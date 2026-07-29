import { useRef, useState } from 'react';
import { UploadCloud, Camera, FileText, ChevronLeft } from 'lucide-react';

const Bracket = ({ className }) => (
  <span
    aria-hidden="true"
    className={`absolute w-9 h-9 border-emerald-500/60 transition-all duration-300 ${className}`}
  />
);

/**
 * PhotoCapture
 * Dark, glassmorphic dropzone/viewfinder for uploading or capturing a menu
 * photo. Calls onCapture(file) once an image is selected — contract
 * unchanged from the previous version.
 */
function PhotoCapture({ onCapture, onBack }) {
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const handleFile = (file) => {
    if (!file) return;
    setPreviewUrl(URL.createObjectURL(file));
    onCapture(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) handleFile(file);
  };

  return (
    <section className="min-h-screen bg-slate-950 text-slate-100 px-5 py-10 animate-fade-up">
      <div className="mx-auto max-w-lg">
        <header className="mb-7">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 text-[13px] font-medium text-slate-400
                hover:text-emerald-300 transition-colors duration-150 mb-3 -ml-1 px-1 py-0.5"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={2.25} />
              Back to profile
            </button>
          )}
          <span className="block text-xs font-semibold uppercase tracking-wider text-emerald-500/80 mb-3">
            Step 02 — The menu
          </span>
          <h1 className="font-serif text-[30px] leading-[1.15] text-slate-50 mb-2">
            Scan the menu.
          </h1>
          <p className="text-slate-400 text-[15px]">
            Snap a photo, drop an image, or upload a PDF — we'll read every dish.
          </p>
        </header>

        <div className="rounded-3xl bg-slate-900/60 backdrop-blur-xl border border-white/10 p-4 sm:p-5">
          <div
            className={`relative rounded-2xl min-h-[280px] flex items-center justify-center
              cursor-pointer overflow-hidden transition-all duration-200
              ${isDragging
                ? 'bg-emerald-500/[0.04] ring-2 ring-emerald-400/40 scale-[1.01]'
                : 'bg-white/[0.02]'}`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            role="button"
            tabIndex={0}
          >
            <Bracket className={`top-3 left-3 border-t-2 border-l-2 rounded-tl-lg ${isDragging ? 'w-11 h-11 drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]' : ''}`} />
            <Bracket className={`top-3 right-3 border-t-2 border-r-2 rounded-tr-lg ${isDragging ? 'w-11 h-11 drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]' : ''}`} />
            <Bracket className={`bottom-3 left-3 border-b-2 border-l-2 rounded-bl-lg ${isDragging ? 'w-11 h-11 drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]' : ''}`} />
            <Bracket className={`bottom-3 right-3 border-b-2 border-r-2 rounded-br-lg ${isDragging ? 'w-11 h-11 drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]' : ''}`} />

            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Menu preview"
                className="w-full h-full max-h-[340px] object-cover rounded-xl"
              />
            ) : (
              <div className="text-center text-slate-400 px-6">
                <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                  <UploadCloud className="w-6 h-6 text-emerald-400" strokeWidth={1.75} />
                </div>
                <p className="font-medium text-slate-200 mb-1">Drop a menu photo here</p>
                <p className="text-sm text-slate-500">or tap to upload — image or PDF</p>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,application/pdf"
            hidden
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => handleFile(e.target.files?.[0])}
          />

          <div className="flex gap-3 mt-4">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3.5
                font-semibold text-[14.5px] text-white bg-gradient-to-br from-emerald-600 to-teal-500
                shadow-[0_10px_26px_-8px_rgba(13,148,136,0.6)]
                hover:shadow-[0_14px_32px_-8px_rgba(13,148,136,0.75)] hover:-translate-y-px
                active:scale-[0.98] transition-all duration-150"
            >
              <Camera className="w-4 h-4" strokeWidth={2} />
              Use live camera
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3.5
                font-semibold text-[14.5px] text-slate-200 bg-white/[0.03] border border-white/10
                hover:border-emerald-400/50 hover:ring-1 hover:ring-emerald-400/30
                active:scale-[0.98] transition-all duration-150"
            >
              <FileText className="w-4 h-4" strokeWidth={2} />
              Upload image / PDF
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PhotoCapture;