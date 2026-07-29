import { useState } from 'react';
import { Volume2, Square, ChevronDown } from 'lucide-react';
import RiskBadge from './RiskBadge.jsx';

const RISK_STYLES = {
  safe: 'border-emerald-500/30 bg-emerald-950/20 hover:border-emerald-400/50',
  caution: 'border-amber-500/30 bg-amber-950/20 hover:border-amber-400/50',
  avoid: 'border-rose-500/30 bg-rose-950/20 hover:border-rose-400/50 shadow-[0_0_28px_-14px_rgba(244,63,94,0.6)]',
};

const NOTE_STYLES = {
  safe: 'border-emerald-500/20 bg-emerald-500/5 text-emerald-200/80',
  caution: 'border-amber-500/20 bg-amber-500/5 text-amber-200/90',
  avoid: 'border-rose-500/20 bg-rose-500/5 text-rose-200/90',
};

/**
 * DishCard
 * Renders a single analyzed dish as a risk-tinted card on the dark canvas.
 *
 * @param {object} dish - {
 *   originalName, translatedName, description, reason, risk ('safe'|'caution'|'avoid'),
 *   modifyNote? (e.g. "Ask server to remove the peanut sauce" — shown for 'caution'),
 *   allergens? (string[] — highlighted for 'avoid', e.g. ['Peanut Oil']),
 *   tags?
 * }
 * @param {number} index
 *
 * NOTE: "Listen" uses the browser's built-in speechSynthesis API. The Azure
 * Speech pipeline stays wired up in VoiceAssistant (via askAssistant) —
 * swap this handler for a real per-dish TTS call if one gets exposed.
 */
function DishCard({ dish, index = 0 }) {
  const {
    originalName,
    translatedName,
    description,
    reason,
    risk,
    modifyNote,
    allergens,
    tags,
  } = dish;
  const [isOpen, setIsOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const handleListen = () => {
    if (!('speechSynthesis' in window)) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(
      [translatedName, description, reason].filter(Boolean).join('. ')
    );
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  };

  return (
    <article
      className={`relative rounded-2xl border backdrop-blur-xl p-5 transition-all duration-200
        hover:-translate-y-0.5 ${RISK_STYLES[risk] ?? RISK_STYLES.caution}`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="font-mono text-[12px] text-slate-500 tracking-wide">
          {String(index + 1).padStart(2, '0')}
        </span>
        <RiskBadge level={risk} />
      </div>

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-serif font-semibold text-[19px] tracking-tight text-slate-50 mb-0.5 truncate">
            {translatedName}
          </h3>
          {originalName && originalName !== translatedName && (
            <p className="font-mono text-[12.5px] text-slate-500 mb-2 truncate">
              {originalName}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleListen}
          aria-label={isSpeaking ? 'Stop reading dish aloud' : 'Read dish aloud'}
          className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center
            transition-all duration-150 border
            ${isSpeaking
              ? 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white border-transparent animate-pulse'
              : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-emerald-400/50 hover:scale-105'}`}
        >
          {isSpeaking ? (
            <Square className="w-3.5 h-3.5" strokeWidth={2.5} />
          ) : (
            <Volume2 className="w-4 h-4" strokeWidth={2} />
          )}
        </button>
      </div>

      {description && (
        <p className="text-[14.5px] text-slate-400 leading-relaxed mb-3">{description}</p>
      )}

      {Array.isArray(tags) && tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {tags.map((tag) => (
            <span
              key={tag}
              className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white/[0.04] text-slate-400"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Modify note — "Ask server to remove [ingredient]" */}
      {risk === 'caution' && modifyNote && (
        <div className={`rounded-xl border px-3.5 py-2.5 text-[13.5px] mb-3 ${NOTE_STYLES.caution}`}>
          {modifyNote}
        </div>
      )}

      {/* Detected allergens — bold explicit callout */}
      {risk === 'avoid' && Array.isArray(allergens) && allergens.length > 0 && (
        <div className={`rounded-xl border px-3.5 py-2.5 text-[13.5px] mb-3 ${NOTE_STYLES.avoid}`}>
          Contains:{' '}
          <span className="font-semibold text-rose-100">{allergens.join(', ')}</span>
        </div>
      )}

      {reason && (
        <div className="border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className="w-full flex items-center justify-between font-mono text-[11px] uppercase
              tracking-[0.08em] text-slate-500"
            aria-expanded={isOpen}
          >
            Why
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
          {isOpen && (
            <p className="mt-2 text-[14px] text-slate-300 animate-fade-up">{reason}</p>
          )}
        </div>
      )}
    </article>
  );
}

export default DishCard;
