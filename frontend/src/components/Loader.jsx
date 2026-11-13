import { Sprout } from "lucide-react";

export const Loader = () => (
  <div className="min-h-screen grid place-items-center" data-testid="app-loader">
    <Sprout className="w-10 h-10 text-[var(--kb-leaf)] animate-pulse" />
  </div>
);

export const Logo = ({ small, light }) => (
  <div className="flex items-center gap-2" data-testid="brand-logo">
    <span className={`grid place-items-center rounded-full ${light ? "bg-[var(--kb-wheat)] text-[var(--kb-forest)]" : "bg-[var(--kb-forest)] text-[var(--kb-wheat)]"} ${small ? "w-9 h-9" : "w-11 h-11"}`}>
      <Sprout className={small ? "w-5 h-5" : "w-6 h-6"} />
    </span>
    <span className={`font-display ${light ? "text-[var(--kb-cream)]" : "text-[var(--kb-forest)]"} ${small ? "text-xl" : "text-2xl"}`}>Kisan Bol</span>
  </div>
);

export const DemoBadge = ({ children, testid }) => (
  <span
    data-testid={testid}
    className="inline-flex items-center gap-1 rounded-full border border-[var(--kb-ochre)]/50 bg-[#FBEFD9] px-3 py-0.5 text-sm font-semibold text-[#8A4B12]"
  >
    {children}
  </span>
);

export const FieldRows = () => (
  <svg viewBox="0 0 400 60" className="w-full h-auto text-[var(--kb-leaf)]/15" aria-hidden="true">
    {[0, 1, 2, 3].map((i) => (
      <path key={i} d={`M0 ${15 + i * 12} Q 200 ${-5 + i * 12} 400 ${15 + i * 12}`} fill="none" stroke="currentColor" strokeWidth="2" />
    ))}
  </svg>
);
