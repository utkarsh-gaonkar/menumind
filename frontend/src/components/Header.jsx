import { ScanLine } from 'lucide-react';

/**
 * Header
 * Compact brand header — emerald gradient badge (leaf + scan reticle) paired
 * with wordmark and a small version/status pill. Sits on the dark slate
 * canvas used throughout the app (ProfileSetup, PhotoCapture, ResultsView).
 */
function Header() {
  return (
    <header className="flex items-center justify-between px-5 py-4 max-w-lg mx-auto w-full">
      <div className="flex items-center gap-3">
        <div className="relative w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-[0_6px_18px_-4px_rgba(16,185,129,0.55)]">
          <ScanLine className="w-5 h-5 text-white" strokeWidth={2.25} />
          <span
            className="absolute inset-0 rounded-xl ring-1 ring-white/25"
            aria-hidden="true"
          />
        </div>

        <div className="leading-none">
          <span className="font-serif text-[19px] font-semibold tracking-tight text-slate-50">
            Menu
            <span className="bg-gradient-to-br from-emerald-400 to-teal-300 bg-clip-text text-transparent">
              Mind
            </span>
          </span>
        </div>
      </div>

    </header>
  );
}

export default Header;
