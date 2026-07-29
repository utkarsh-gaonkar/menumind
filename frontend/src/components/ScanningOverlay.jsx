import { useEffect, useState } from 'react';
import { Utensils } from 'lucide-react';

const STAGES = [
  'Reading the menu…',
  'Translating dishes…',
  'Analyzing menu against your dietary rules…',
];

const Corner = ({ className }) => (
  <span
    aria-hidden="true"
    className={`absolute w-8 h-8 border-emerald-400 drop-shadow-[0_0_6px_rgba(52,211,153,0.7)] ${className}`}
  />
);

/**
 * ScanningOverlay
 * Full-screen AR-style viewfinder shown while OCR -> translate -> analyze runs.
 * Purely presentational; parent still controls when it unmounts.
 */
function ScanningOverlay() {
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStageIndex((prev) => (prev + 1) % STAGES.length);
    }, 1800);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className="flex flex-col items-center justify-center min-h-screen text-center bg-slate-950 text-slate-100 px-6"
      role="status"
      aria-live="polite"
    >
      <div className="relative w-64 h-48 mb-8">
        <Corner className="top-0 left-0 border-t-2 border-l-2 rounded-tl-md" />
        <Corner className="top-0 right-0 border-t-2 border-r-2 rounded-tr-md" />
        <Corner className="bottom-0 left-0 border-b-2 border-l-2 rounded-bl-md" />
        <Corner className="bottom-0 right-0 border-b-2 border-r-2 rounded-br-md" />

        {/* laser sweep */}
        <div
          className="absolute left-1 right-1 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent
            shadow-[0_0_10px_2px_rgba(52,211,153,0.8)] animate-scan"
        />

        <div className="absolute inset-6 rounded-lg bg-white/[0.02] border border-white/5 flex items-center justify-center">
          <Utensils className="w-9 h-9 text-emerald-400/70" strokeWidth={1.5} />
        </div>
      </div>

      <p className="font-mono text-[13px] text-slate-400 mb-4 min-h-[18px]">
        {STAGES[stageIndex]}
      </p>

      <div className="flex gap-2">
        {STAGES.map((_, i) => (
          <span
            key={i}
            className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
              i === stageIndex
                ? 'bg-gradient-to-br from-emerald-600 to-teal-500'
                : 'bg-white/15'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export default ScanningOverlay;
