import { useState } from "react";
import { ChevronDown, ExternalLink, FileText, ListChecks, Phone, Search } from "lucide-react";
import { ListenButton } from "@/components/ListenButton";
import { useApp } from "@/context/AppContext";
import { pick } from "@/lib/i18n";

const telHref = (num) => `tel:${num.replace(/[^0-9+]/g, "")}`;

export const SchemeResultCard = ({ scheme: s, reasons = [], tone = "eligible", defaultOpen = false }) => {
  const { t, lang } = useApp();
  const [open, setOpen] = useState(defaultOpen);
  const name = pick(s.name, lang);
  const edge = tone === "not_eligible" ? "border-t-[#C06B4A]" : tone === "maybe" ? "border-t-[var(--kb-ochre)]" : "border-t-[var(--kb-leaf)]";

  return (
    <article className={`kb-card p-5 border-t-[3px] ${edge}`} data-testid={`scheme-result-${s.id}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="kb-eyebrow text-[var(--kb-sage)]">{t(`level_${s.level}`)}</p>
          <h3 className="mt-1 font-display text-2xl text-[var(--kb-forest)] leading-snug">{name}</h3>
        </div>
      </div>
      <p className="mt-2 text-base leading-relaxed text-[#4A5850]">{pick(s.benefit, lang)}</p>

      {reasons.length > 0 && (
        <div className="mt-3 rounded-2xl bg-[var(--kb-cream)] p-3" data-testid={`scheme-reasons-${s.id}`}>
          <p className="text-sm font-bold text-[var(--kb-forest)]">{t("eligWhy")}</p>
          <ul className="mt-1 list-disc pl-5 text-sm text-[#4A5850]">
            {reasons.map((r, i) => <li key={i}>{pick(r, lang)}</li>)}
          </ul>
        </div>
      )}

      <div className="mt-3"><ListenButton text={`${name}. ${pick(s.benefit, lang)}`} testid={`tts-listen-scheme-${s.id}`} /></div>

      <button onClick={() => setOpen((o) => !o)} data-testid={`scheme-toggle-${s.id}`} aria-expanded={open}
        className="kb-press mt-3 inline-flex items-center gap-1 rounded-full border border-[#D6CBB5] bg-white px-4 h-11 font-semibold">
        {t("details")} <ChevronDown className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="mt-4 grid gap-4 kb-rise" data-testid={`scheme-detail-${s.id}`}>
          <div>
            <p className="flex items-center gap-2 text-sm font-bold text-[var(--kb-forest)]"><FileText className="w-4 h-4" /> {t("documents")}</p>
            <ul className="mt-1 list-disc pl-6 text-base text-[#4A5850]">{pick(s.documents, lang).map((d) => <li key={d}>{d}</li>)}</ul>
          </div>
          <div>
            <p className="flex items-center gap-2 text-sm font-bold text-[var(--kb-forest)]"><ListChecks className="w-4 h-4" /> {t("schSteps")}</p>
            <ol className="mt-1 list-decimal pl-6 text-base text-[#4A5850]">{s.steps.map((st, i) => <li key={i}>{pick(st, lang)}</li>)}</ol>
            <p className="mt-2 text-sm text-[#708277]">{pick(s.apply.offline, lang)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {s.apply.website && (
              <a href={s.apply.website} target="_blank" rel="noreferrer" data-testid={`scheme-apply-${s.id}`}
                className="kb-press inline-flex items-center gap-2 rounded-full bg-[var(--kb-forest)] text-[var(--kb-cream)] px-4 h-11 font-semibold">
                <ExternalLink className="w-4 h-4" /> {t("schApplyOnline")}
              </a>
            )}
            {s.status_link && (
              <a href={s.status_link} target="_blank" rel="noreferrer" data-testid={`scheme-status-${s.id}`}
                className="kb-press inline-flex items-center gap-2 rounded-full border-2 border-[var(--kb-forest)] text-[var(--kb-forest)] px-4 h-11 font-semibold">
                <Search className="w-4 h-4" /> {t("schStatus")}
              </a>
            )}
          </div>
          <div>
            <p className="flex items-center gap-2 text-sm font-bold text-[var(--kb-forest)]"><Phone className="w-4 h-4" /> {t("schHelpline")}</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {s.helplines.map((h) => h === "TO_VERIFY" ? (
                <span key={h} className="rounded-full bg-[var(--kb-sand)] px-3 h-10 inline-flex items-center text-sm text-[#8A4B12]">{t("schHelplineTodo")}</span>
              ) : (
                <a key={h} href={telHref(h)} data-testid={`scheme-call-${s.id}-${h}`}
                  className="kb-press inline-flex items-center gap-2 rounded-full bg-[#E3EFE6] text-[var(--kb-forest)] px-4 h-10 font-semibold">
                  <Phone className="w-4 h-4" /> {h}
                </a>
              ))}
            </div>
          </div>
          {s.source_url && (
            <a href={s.source_url} target="_blank" rel="noreferrer" data-testid={`scheme-source-${s.id}`}
              className="inline-flex items-center gap-1 text-sm text-[var(--kb-sage)] underline">
              {t("schSource")} <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}
    </article>
  );
};
