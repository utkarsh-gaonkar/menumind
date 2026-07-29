import { useMemo, useState } from 'react';
import { RotateCcw, FileOutput, X, ChevronLeft, SlidersHorizontal } from 'lucide-react';
import DishCard from './DishCard.jsx';

const FILTERS = [
  { key: 'all', label: 'All items', dot: null },
  { key: 'safe', label: 'Safe only', dot: '🟢' },
  { key: 'caution', label: 'Needs customization', dot: '🟡' },
  { key: 'avoid', label: 'Unsafe', dot: '🔴' },
];

function buildProfileSummary(profile) {
  if (!profile) return null;
  const parts = [];
  if (profile.diet && profile.diet !== 'None') parts.push(profile.diet);

  const severe = (profile.allergens ?? []).filter((a) => a.severity === 'severe');
  const avoided = (profile.allergens ?? []).filter((a) => a.severity === 'avoid');

  avoided.forEach((a) => parts.push(`No ${a.label}`));
  severe.forEach((a) => parts.push(`Severe ${a.label} allergy`));

  return parts.length > 0 ? parts.join(' • ') : 'No restrictions set';
}

/**
 * ResultsView
 * Structured dashboard for scanned dishes: profile summary banner, risk
 * filter tabs, dish cards, and a bottom action bar (rescan / waitstaff card).
 *
 * @param {object} profile - { diet, allergens, language }
 * @param {Array} dishes
 * @param {() => void} onRescan
 * @param {() => void} [onBackToCapture] - return to Step 02 (retake/re-upload the menu)
 * @param {() => void} [onBackToProfile] - return to Step 01 (edit diet/allergens/language)
 */
function ResultsView({ profile, dishes, onRescan, onBackToCapture, onBackToProfile }) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [showExport, setShowExport] = useState(false);

  const profileSummary = useMemo(() => buildProfileSummary(profile), [profile]);

  const counts = useMemo(() => {
    const base = { all: dishes.length, safe: 0, caution: 0, avoid: 0 };
    dishes.forEach((d) => {
      if (base[d.risk] !== undefined) base[d.risk] += 1;
    });
    return base;
  }, [dishes]);

  const filteredDishes = useMemo(
    () => (activeFilter === 'all' ? dishes : dishes.filter((d) => d.risk === activeFilter)),
    [dishes, activeFilter]
  );

  return (
    <section className="min-h-screen bg-slate-950 text-slate-100 px-5 pt-10 pb-44 sm:pb-32">
      <div className="mx-auto max-w-lg">
        <header className="mb-6">
          {onBackToCapture && (
            <button
              type="button"
              onClick={onBackToCapture}
              className="inline-flex items-center gap-1 text-[13px] font-medium text-slate-400
                hover:text-emerald-300 transition-colors duration-150 mb-3 -ml-1 px-1 py-0.5"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={2.25} />
              Back to menu photo
            </button>
          )}
          <span className="block text-xs font-semibold uppercase tracking-wider text-emerald-500/80 mb-3">
            Step 03 — Your read
          </span>
          <h1 className="font-serif text-[30px] leading-[1.15] text-slate-50">
            Here's what's on the menu.
          </h1>
        </header>

        {/* Active profile summary banner, with a direct path back to Step 01 */}
        {profileSummary && (
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] px-4 py-3.5 mb-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="block font-mono text-[10.5px] uppercase tracking-[0.1em] text-emerald-400/80 mb-1">
                  Active profile
                </span>
                <p className="text-[14px] text-slate-200 leading-relaxed">{profileSummary}</p>
              </div>
              {onBackToProfile && (
                <button
                  type="button"
                  onClick={onBackToProfile}
                  className="shrink-0 inline-flex items-center gap-1 rounded-full border border-emerald-400/30
                    bg-white/[0.03] px-3 py-1.5 text-[12px] font-medium text-emerald-300
                    hover:border-emerald-400/60 hover:bg-emerald-500/10 transition-all duration-150"
                >
                  <SlidersHorizontal className="w-3 h-3" strokeWidth={2.25} />
                  Edit
                </button>
              )}
            </div>
          </div>
        )}

        {/* Filter tabs — horizontally scrollable on mobile, with edge fade masks
            instead of a visible scrollbar so it reads as "more content" rather
            than a layout bug. */}
        <div className="relative mb-6 -mx-5 sm:mx-0">
          <div
            className="flex gap-2 overflow-x-auto pb-1 px-5 sm:px-0
              snap-x snap-mandatory scroll-smooth scrollbar-none"
          >
            {FILTERS.map((f) => {
              const active = activeFilter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setActiveFilter(f.key)}
                  className={`shrink-0 snap-start inline-flex items-center gap-1.5 rounded-full border px-4 py-2
                    text-[13px] font-medium whitespace-nowrap transition-all duration-200
                    ${active
                      ? 'bg-gradient-to-br from-emerald-600 to-teal-500 text-white border-transparent shadow-[0_6px_18px_-6px_rgba(13,148,136,0.6)]'
                      : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-emerald-400/40'}`}
                >
                  {f.dot && <span aria-hidden="true">{f.dot}</span>}
                  {f.label}
                  <span className={`text-[11px] ${active ? 'text-white/80' : 'text-slate-500'}`}>
                    {counts[f.key]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Edge fade masks — hint that the row scrolls, without a scrollbar */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-6 sm:w-0
              bg-gradient-to-r from-slate-950 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-0
              bg-gradient-to-l from-slate-950 to-transparent"
          />
        </div>

        {filteredDishes.length === 0 ? (
          <p className="text-slate-400 text-[14.5px] text-center py-10">
            No dishes match this filter yet.
          </p>
        ) : (
          <div className="grid gap-4">
            {filteredDishes.map((dish, i) => (
              <DishCard key={dish.id ?? `${dish.translatedName}-${i}`} dish={dish} index={i} />
            ))}
          </div>
        )}
      </div>

      {/* Bottom action bar — stacks full-width on narrow screens (where two
          side-by-side buttons would truncate their labels), and sits as a
          clean horizontal row from `sm` up. Labels swap to a shorter form on
          mobile rather than truncating with an ellipsis. */}
      <div
        className="fixed bottom-0 left-0 right-0 z-10 border-t border-white/10
          bg-slate-950/90 backdrop-blur-xl px-4 sm:px-5 py-3 sm:py-4
          pb-[calc(0.75rem+env(safe-area-inset-bottom))]
          sm:pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto max-w-lg flex flex-col sm:flex-row gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onRescan}
            className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3
              font-semibold text-[14px] text-slate-200 bg-white/[0.03] border border-white/10
              whitespace-nowrap hover:border-emerald-400/50 hover:ring-1 hover:ring-emerald-400/30
              active:scale-[0.98] transition-all duration-150"
          >
            <RotateCcw className="w-4 h-4 shrink-0" strokeWidth={2} />
            <span className="sm:hidden">Scan new menu</span>
            <span className="hidden sm:inline">Scan another menu</span>
          </button>
          <button
            type="button"
            onClick={() => setShowExport(true)}
            className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3
              font-semibold text-[14px] text-white bg-gradient-to-br from-emerald-600 to-teal-500
              shadow-[0_10px_26px_-8px_rgba(13,148,136,0.6)] whitespace-nowrap
              hover:shadow-[0_14px_32px_-8px_rgba(13,148,136,0.75)]
              active:scale-[0.98] transition-all duration-150"
          >
            <FileOutput className="w-4 h-4 shrink-0" strokeWidth={2} />
            <span className="sm:hidden">Export card</span>
            <span className="hidden sm:inline">Export waitstaff card</span>
          </button>
        </div>
      </div>

      {showExport && (
        <WaitstaffCardModal
          profile={profile}
          profileSummary={profileSummary}
          dishes={dishes}
          onClose={() => setShowExport(false)}
        />
      )}
    </section>
  );
}

/**
 * WaitstaffCardModal
 * A printable translation summary a diner can hand to their server:
 * dietary rules + any dish flagged 'caution' or 'avoid', with the specific
 * ingredient to call out.
 */
function WaitstaffCardModal({ profile, profileSummary, dishes, onClose }) {
  const flagged = dishes.filter((d) => d.risk === 'caution' || d.risk === 'avoid');

  return (
    <div
      className="fixed inset-0 z-30 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-label="Waitstaff card"
    >
      <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-white/10 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h2 className="font-serif text-[17px] font-semibold text-slate-50">Waitstaff card</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-white/5"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        <div className="px-5 py-5" id="waitstaff-card-print">
          <p className="text-[13.5px] text-slate-400 mb-4">
            Show this to your server — translated in {profile?.language?.toUpperCase() ?? 'their language'}.
          </p>

          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] px-4 py-3 mb-4">
            <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-emerald-400/80 mb-1">
              Dietary rules
            </span>
            <p className="text-[14px] text-slate-200">{profileSummary}</p>
          </div>

          {flagged.length === 0 ? (
            <p className="text-[14px] text-slate-400">
              Every dish on this menu matched your profile — nothing to flag.
            </p>
          ) : (
            <div className="space-y-3">
              {flagged.map((dish, i) => (
                <div
                  key={dish.id ?? i}
                  className={`rounded-xl border px-3.5 py-3 text-[13.5px] ${
                    dish.risk === 'avoid'
                      ? 'border-rose-500/30 bg-rose-950/20 text-rose-200'
                      : 'border-amber-500/30 bg-amber-950/20 text-amber-200'
                  }`}
                >
                  <p className="font-semibold text-slate-50 mb-0.5">{dish.translatedName}</p>
                  {dish.risk === 'avoid' && Array.isArray(dish.allergens) && dish.allergens.length > 0 && (
                    <p>Contains: <span className="font-semibold">{dish.allergens.join(', ')}</span></p>
                  )}
                  {dish.risk === 'caution' && dish.modifyNote && <p>{dish.modifyNote}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-5 pb-5">
          <button
            type="button"
            onClick={() => window.print()}
            className="w-full rounded-xl px-4 py-3 font-semibold text-[14px] text-white
              bg-gradient-to-br from-emerald-600 to-teal-500
              shadow-[0_10px_26px_-8px_rgba(13,148,136,0.6)]
              active:scale-[0.98] transition-all duration-150"
          >
            Print / save card
          </button>
        </div>
      </div>
    </div>
  );
}

export default ResultsView;