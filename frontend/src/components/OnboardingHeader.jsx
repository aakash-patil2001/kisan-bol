import { useApp } from "@/context/AppContext";

export const OnboardingHeader = ({ step, sub, progress }) => {
  const { t } = useApp();
  return (
    <div className="mb-6" data-testid="onboarding-header">
      <div className="flex items-baseline justify-between gap-3">
        <p className="kb-eyebrow text-[var(--kb-sage)]" data-testid="onboarding-step-label">{t("obStep", { n: step })}</p>
        {sub && <p className="text-sm font-semibold text-[#708277]" data-testid="onboarding-question-count">{sub}</p>}
      </div>
      <h1 className="mt-1 font-display text-3xl sm:text-4xl text-[var(--kb-forest)]">{t(step === 1 ? "obAbout" : "obFarm")}</h1>
      <div className="mt-4 grid grid-cols-2 gap-1.5">
        {[1, 2].map((s) => (
          <span key={s} className="h-1.5 rounded-full bg-[#E0D7C6] overflow-hidden">
            <span className="block h-full bg-[var(--kb-leaf)] transition-[width] duration-500"
              style={{ width: s < step ? "100%" : s === step ? `${Math.max(8, progress * 100)}%` : "0%" }} />
          </span>
        ))}
      </div>
    </div>
  );
};
