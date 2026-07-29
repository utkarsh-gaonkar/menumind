import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const DIET_OPTIONS = [
  { label: 'Vegetarian', icon: '🥬' },
  { label: 'Vegan', icon: '🥦' },
  { label: 'None', icon: '🍽️' },
];

const ALLERGEN_OPTIONS = [
  { label: 'Nuts', icon: '🥜' },
  { label: 'Dairy', icon: '🧀' },
  { label: 'Gluten', icon: '🌾' },
  { label: 'Shellfish', icon: '🦐' },
  { label: 'Eggs', icon: '🥚' },
  { label: 'Soy', icon: '🫘' },
  { label: 'Fish', icon: '🐟' },
  { label: 'Sesame', icon: '🫙' },
];

const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'it', label: 'Italian' },
  { code: 'ja', label: 'Japanese' },
  { code: 'zh', label: 'Chinese' },
];

// Severity progression for allergen chips: off -> avoid -> severe -> off
const SEVERITY_CONFIG = {
  avoid: {
    label: 'Avoid',
    ring: 'ring-2 ring-amber-400/70 border-amber-400/60',
    fill: 'bg-amber-400/15 text-amber-300',
    badge: 'bg-amber-400 text-amber-950',
  },
  severe: {
    label: 'Severe',
    ring: 'ring-2 ring-rose-500/80 border-rose-500/70',
    fill: 'bg-rose-500/15 text-rose-300',
    badge: 'bg-rose-500 text-white',
  },
};

/**
 * ProfileSetup
 * First step of the flow: collect diet, allergens (with severity), and target language.
 * Calls onComplete({ diet, allergens, language }).
 *
 * NOTE ON CONTRACT CHANGE: `allergens` now is an array of
 * { label: string, severity: 'avoid' | 'severe' } instead of plain strings,
 * to support the single-tap ("avoid") / double-tap ("severe allergy")
 * distinction requested in the design brief. Downstream consumers
 * (DishCard / scanMenu payload) should read `.label` and `.severity`.
 */
function ProfileSetup({ onComplete, initialProfile }) {
  const [diet, setDiet] = useState(initialProfile?.diet ?? 'None');
  const [allergens, setAllergens] = useState(initialProfile?.allergens ?? []); // { label, severity }[]
  const [language, setLanguage] = useState(initialProfile?.language ?? 'en');
  const [customAllergen, setCustomAllergen] = useState('');
  const [inputFocused, setInputFocused] = useState(false);

  const clickTimers = useRef({});

  const getSeverity = (label) => allergens.find((a) => a.label === label)?.severity ?? null;

  const setSeverity = (label, severity) => {
    setAllergens((prev) => {
      const withoutLabel = prev.filter((a) => a.label !== label);
      return severity ? [...withoutLabel, { label, severity }] : withoutLabel;
    });
  };

  // Distinguish single vs double click without relying on onDoubleClick,
  // so the intermediate "avoid" state is reachable on tap-only (mobile) devices.
  const handleAllergenTap = (label) => {
    const current = getSeverity(label);

    if (clickTimers.current[label]) {
      clearTimeout(clickTimers.current[label]);
      clickTimers.current[label] = null;
      // second tap within window -> escalate/toggle severe
      setSeverity(label, current === 'severe' ? null : 'severe');
      return;
    }

    clickTimers.current[label] = setTimeout(() => {
      clickTimers.current[label] = null;
      // single tap resolved -> toggle avoid (unless already severe, then clear)
      setSeverity(label, current === 'avoid' ? null : current === 'severe' ? null : 'avoid');
    }, 260);
  };

  const addCustomAllergen = () => {
    const value = customAllergen.trim();
    if (!value) return;
    setAllergens((prev) =>
      prev.some((a) => a.label === value) ? prev : [...prev, { label: value, severity: 'avoid' }]
    );
    setCustomAllergen('');
  };

  const handleCustomKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addCustomAllergen();
    }
  };

  const customEntries = allergens.filter(
    (a) => !ALLERGEN_OPTIONS.some((opt) => opt.label === a.label)
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    onComplete({ diet, allergens, language });
  };

  const renderAllergenChip = ({ label, icon, isCustom = false }) => {
    const severity = getSeverity(label);
    const cfg = severity ? SEVERITY_CONFIG[severity] : null;

    return (
      <motion.button
        type="button"
        key={label}
        onClick={() => handleAllergenTap(label)}
        aria-pressed={Boolean(severity)}
        aria-label={
          severity
            ? `${label}, marked ${cfg.label}. Tap to change, double-tap to mark severe.`
            : `${label}. Tap once for avoid, tap twice for severe allergy.`
        }
        title={isCustom ? 'Tap to remove tag' : undefined}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.95 }}
        animate={severity ? { y: -2 } : { y: 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 20 }}
        className={`relative inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5
          text-[13.5px] font-medium backdrop-blur-xl transition-colors duration-300 ease-out
          ${
            severity
              ? `${cfg.ring} ${cfg.fill} shadow-lg shadow-black/10`
              : 'border-white/10 bg-white/[0.03] text-slate-200 hover:border-emerald-400/50 hover:ring-1 hover:ring-emerald-400/30'
          }`}
      >
        {icon && <span aria-hidden="true">{icon}</span>}
        {label}
        {isCustom && !severity && <span className="ml-1 opacity-60" aria-hidden="true">✕</span>}

        <AnimatePresence>
          {severity && (
            <motion.span
              key={severity}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 15 }}
              className={`absolute -top-2 -right-2 flex items-center justify-center rounded-full
                text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 ${cfg.badge}`}
            >
              {severity === 'severe' ? '⚠ Severe' : '✓ Avoid'}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    );
  };

  return (
    <section className="min-h-screen bg-slate-950 text-slate-100 px-5 py-10">
      <div className="mx-auto max-w-lg">
        <header className="mb-9">
          <span className="block text-xs font-semibold uppercase tracking-wider text-emerald-500/80 mb-3">
            {initialProfile ? 'Edit profile' : 'Your profile'}
          </span>
          <h1 className="font-serif text-[32px] leading-[1.15] text-slate-50 mb-2">
            {initialProfile ? 'Update how you eat.' : 'Tell us how you eat.'}
          </h1>
          <p className="text-slate-400 text-[15px]">
            MenuMind checks every dish against these rules before you scan a menu.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-10">
          {/* Diet type */}
          <fieldset className="border-none p-0 m-0">
            <legend className="text-xs font-semibold uppercase tracking-wider text-emerald-500/70 mb-3">
              Diet type
            </legend>
            <div className="flex flex-wrap gap-2.5">
              {DIET_OPTIONS.map(({ label: option, icon }) => {
                const active = diet === option;
                return (
                  <motion.button
                    type="button"
                    key={option}
                    onClick={() => setDiet(option)}
                    aria-pressed={active}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.95 }}
                    className={`rounded-full border px-4 py-2.5 text-[13.5px] font-medium
                      backdrop-blur-xl transition-all duration-300 ease-out
                      ${
                        active
                          ? 'bg-gradient-to-br from-emerald-600 to-teal-500 text-white border-transparent shadow-lg shadow-emerald-900/40 -translate-y-0.5'
                          : 'border-white/10 bg-white/[0.03] text-slate-200 hover:border-emerald-400/50 hover:ring-1 hover:ring-emerald-400/30'
                      }`}
                  >
                    <span className="mr-1.5" aria-hidden="true">{icon}</span>
                    {option}
                  </motion.button>
                );
              })}
            </div>
          </fieldset>

          {/* Allergens */}
          <fieldset className="border-none p-0 m-0">
            <legend className="text-xs font-semibold uppercase tracking-wider text-emerald-500/70 mb-1">
              Allergens to avoid
            </legend>
            <p className="text-[12.5px] text-slate-500 mb-3">
              Tap once for “avoid,” tap twice for a severe allergy.
            </p>

            <div className="flex flex-wrap gap-2.5 mb-4">
              {ALLERGEN_OPTIONS.map((opt) => renderAllergenChip(opt))}
              {customEntries.map((a) => renderAllergenChip({ label: a.label, isCustom: true }))}
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={customAllergen}
                  onChange={(e) => setCustomAllergen(e.target.value)}
                  onKeyDown={handleCustomKeyDown}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  placeholder="Add a custom ingredient — e.g. Mushrooms"
                  className={`w-full rounded-xl px-4 py-3 text-[14.5px] bg-white/[0.03]
                    text-slate-100 placeholder:text-slate-500 border
                    shadow-[inset_0_1px_4px_rgba(0,0,0,0.35)]
                    transition-all duration-300 ease-out outline-none
                    ${
                      inputFocused
                        ? 'border-emerald-400/60 ring-2 ring-emerald-400/30'
                        : 'border-white/10'
                    }`}
                />
              </div>
              <button
                type="button"
                onClick={addCustomAllergen}
                className="rounded-xl px-4 text-[13.5px] font-medium text-slate-200 border border-white/10
                  bg-white/[0.03] hover:border-emerald-400/50 hover:ring-1 hover:ring-emerald-400/30
                  transition-all duration-300 ease-out"
              >
                Add
              </button>
            </div>
          </fieldset>

          {/* Language */}
          <fieldset className="border-none p-0 m-0">
            <legend className="text-xs font-semibold uppercase tracking-wider text-emerald-500/70 mb-3">
              Translate menu to
            </legend>
            <select
              className="w-full rounded-xl px-4 py-3.5 text-[15px] bg-white/[0.03] text-slate-100
                border border-white/10 backdrop-blur-xl appearance-none
                focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/30 outline-none
                bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 20 20%22 fill=%22none%22><path d=%22M5 8l5 5 5-5%22 stroke=%22%2334d399%22 stroke-width=%221.6%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22/></svg>')] bg-no-repeat bg-[right_14px_center]"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code} className="bg-slate-900">
                  {opt.label}
                </option>
              ))}
            </select>
          </fieldset>

          <motion.button
            type="submit"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            className="w-full rounded-xl px-5 py-3.5 font-semibold text-[15px] text-white
              bg-gradient-to-br from-emerald-600 to-teal-500
              shadow-[0_10px_30px_-8px_rgba(13,148,136,0.6)]
              hover:shadow-[0_14px_36px_-8px_rgba(13,148,136,0.75)]
              transition-all duration-300 ease-out"
          >
            {initialProfile ? 'Save changes →' : 'Start scanning →'}
          </motion.button>
        </form>
      </div>
    </section>
  );
}

export default ProfileSetup;