import { Check, AlertTriangle, AlertOctagon } from 'lucide-react';

const RISK_CONFIG = {
  safe: {
    label: 'Safe to order',
    Icon: Check,
    className: 'text-emerald-300 bg-emerald-500/10 border-emerald-400/30',
  },
  caution: {
    label: 'Modify order',
    Icon: AlertTriangle,
    className: 'text-amber-300 bg-amber-400/10 border-amber-400/30',
  },
  avoid: {
    label: 'Unsafe',
    Icon: AlertOctagon,
    className: 'text-rose-300 bg-rose-500/15 border-rose-500/40',
  },
};

/**
 * RiskBadge
 * @param {'safe'|'caution'|'avoid'} level
 */
function RiskBadge({ level = 'caution' }) {
  const { label, Icon, className } = RISK_CONFIG[level] ?? RISK_CONFIG.caution;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase
        tracking-[0.06em] px-3 py-1.5 rounded-full border backdrop-blur-xl ${className}`}
    >
      <Icon className="w-3 h-3" strokeWidth={2.5} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export default RiskBadge;
