import { useState } from "react";
import { Check, ChevronDown, ExternalLink, Heart, Info } from "lucide-react";
import { ListenButton } from "@/components/ListenButton";
import { DemoBadge } from "@/components/Loader";
import { useApp } from "@/context/AppContext";
import { pick } from "@/lib/i18n";

const Detail = ({ label, children }) => (
  <div className="py-3 border-t border-[#EDE5D5] first:border-t-0">
    <p className="text-sm font-bold text-[var(--kb-forest)]">{label}</p>
    <div className="text-base leading-relaxed text-[#4A5850]">{children}</div>
  </div>
);

const SchemeCard = ({ s, tracked, onInterested }) => {
  const { t, lang } = useApp();
  const [open, setOpen] = useState(false);
  const name = pick(s.name, lang);
  return (
    <article className="kb-card p-5 sm:p-6 border-t-[3px] border-t-[var(--kb-ochre)]" data-testid={`scheme-card-${s.id}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="kb-eyebrow text-[var(--kb-sage)]">{t(`level_${s.level}`)}</p>
        {!s.verified && <DemoBadge testid={`scheme-demo-${s.id}`}>{t("demoInfo")}</DemoBadge>}
      </div>
      <h3 className="mt-2 font-display text-2xl text-[var(--kb-forest)] leading-snug">{name}</h3>
      <p className="mt-1 text-base leading-relaxed text-[#4A5850]">{pick(s.desc, lang)}</p>
      {open && (
        <div className="mt-4 rounded-2xl bg-[var(--kb-cream)] px-4 kb-rise" data-testid={`scheme-details-${s.id}`}>
          <Detail label={t("eligibility")}>{pick(s.eligibility, lang)}</Detail>
          <Detail label={t("benefits")}>{s.benefits ? pick(s.benefits, lang) : t("notVerified")}</Detail>
          <Detail label={t("documents")}>
            <ul className="list-disc pl-5">{pick(s.documents, lang).map((d) => <li key={d}>{d}</li>)}</ul>
          </Detail>
          <Detail label={t("process")}>{pick(s.process, lang)}</Detail>
          <Detail label={t("officialLink")}>
            {s.official_link ? (
              <a href={s.official_link} target="_blank" rel="noopener noreferrer" data-testid={`scheme-link-${s.id}`}
                className="inline-flex items-center gap-1 font-semibold text-[var(--kb-leaf)] underline underline-offset-4">
                {s.official_link.replace("https://", "")} <ExternalLink className="w-4 h-4" />
              </a>
            ) : t("linkNA")}
          </Detail>
          <Detail label={t("deadline")}>{s.deadline || t("deadlineNA")}</Detail>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button onClick={() => onInterested(s.id)} disabled={tracked} data-testid={`scheme-interested-${s.id}-button`}
          className={`kb-press inline-flex items-center gap-2 rounded-full px-5 h-12 font-semibold ${tracked ? "bg-[#E3EFE6] text-[var(--kb-forest)]" : "bg-[var(--kb-forest)] text-[var(--kb-cream)] hover:bg-[var(--kb-leaf)]"}`}>
          {tracked ? <Check className="w-5 h-5" /> : <Heart className="w-5 h-5" />} {tracked ? t("tracking") : t("imInterested")}
        </button>
        <button onClick={() => setOpen((o) => !o)} data-testid={`scheme-details-toggle-${s.id}`} aria-expanded={open}
          className="kb-press inline-flex items-center gap-1 rounded-full border border-[#D6CBB5] bg-white px-4 h-12 font-semibold">
          {t("details")} <ChevronDown className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        <ListenButton text={`${name}. ${pick(s.desc, lang)}`} testid={`tts-listen-scheme-${s.id}`} />
      </div>
    </article>
  );
};

export const SchemesList = ({ tracks, onInterested }) => {
  const { t, content } = useApp();
  const trackedIds = new Set(tracks.map((x) => x.scheme_id));
  const groups = [["maharashtra", "mhSchemes"], ["central", "centralSchemes"]];
  return (
    <div className="grid gap-10" data-testid="tech-schemes-section">
      <p className="flex gap-2 rounded-2xl bg-[#FBEFD9] px-4 py-3 text-sm text-[#6B3A0F]" data-testid="schemes-sample-note">
        <Info className="w-4 h-4 shrink-0 mt-0.5" /> {t("sampleNote")}
      </p>
      {groups.map(([level, label]) => (
        <section key={level} data-testid={`scheme-group-${level}`}>
          <h3 className="font-display text-2xl sm:text-3xl text-[var(--kb-forest)] mb-4">{t(label)}</h3>
          <div className="grid md:grid-cols-2 gap-4">
            {content.schemes.filter((s) => s.level === level).map((s) => (
              <SchemeCard key={s.id} s={s} tracked={trackedIds.has(s.id)} onInterested={onInterested} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};
