import { useState } from "react";
import { Check, ChevronDown, Cpu, Heart, Landmark, Info } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ListenButton } from "@/components/ListenButton";
import { useApp } from "@/context/AppContext";
import { pick } from "@/lib/i18n";

const SchemeCard = ({ s, tracked, onInterested }) => {
  const { t, lang } = useApp();
  const [open, setOpen] = useState(false);
  const name = pick(s.name, lang);
  return (
    <article className="rounded-3xl border border-[#E0D7C6] bg-[var(--kb-cream)] p-5" data-testid={`scheme-card-${s.id}`}>
      <p className="text-xs font-bold uppercase tracking-wide text-[var(--kb-sage)]">{t(`level_${s.level}`)}</p>
      <h3 className="mt-1 text-xl font-bold text-[var(--kb-forest)] leading-snug">{name}</h3>
      <p className="mt-1 text-base leading-relaxed text-[#4A5850]">{pick(s.desc, lang)}</p>
      {open && (
        <div className="mt-3 space-y-3 text-base kb-rise" data-testid={`scheme-details-${s.id}`}>
          <div><p className="font-semibold">{t("eligibility")}</p><p className="text-[#4A5850]">{pick(s.eligibility, lang)}</p></div>
          <div><p className="font-semibold">{t("process")}</p><p className="text-[#4A5850]">{pick(s.process, lang)}</p></div>
          <div>
            <p className="font-semibold">{t("documents")}</p>
            <ul className="list-disc pl-5 text-[#4A5850]">{pick(s.documents, lang).map((d) => <li key={d}>{d}</li>)}</ul>
          </div>
          <div><p className="font-semibold">{t("deadline")}</p><p className="text-[#4A5850]">{s.deadline || t("deadlineNA")}</p></div>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          onClick={() => onInterested(s.id)}
          disabled={tracked}
          data-testid={`scheme-interested-${s.id}-button`}
          className={`kb-press inline-flex items-center gap-2 rounded-full px-5 h-12 font-semibold ${tracked ? "bg-[#E3EFE6] text-[var(--kb-forest)]" : "bg-[var(--kb-forest)] text-[var(--kb-cream)] hover:bg-[var(--kb-leaf)]"}`}
        >
          {tracked ? <Check className="w-5 h-5" /> : <Heart className="w-5 h-5" />} {tracked ? t("tracking") : t("imInterested")}
        </button>
        <button onClick={() => setOpen((o) => !o)} data-testid={`scheme-details-toggle-${s.id}`} className="kb-press inline-flex items-center gap-1 rounded-full border border-[#D6CBB5] bg-white px-4 h-12 font-semibold">
          {t("details")} <ChevronDown className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        <ListenButton text={`${name}. ${pick(s.desc, lang)}`} testid={`tts-listen-scheme-${s.id}`} />
      </div>
    </article>
  );
};

const TechCard = ({ item }) => {
  const { t, lang } = useApp();
  const title = pick(item.title, lang);
  return (
    <article className="rounded-3xl border border-[#E0D7C6] bg-[var(--kb-cream)] p-5" data-testid={`tech-card-${item.id}`}>
      <p className="text-xs font-bold uppercase tracking-wide text-[var(--kb-ochre)]">{t(`cat_${item.category}`)}</p>
      <h3 className="mt-1 text-xl font-bold text-[var(--kb-forest)]">{title}</h3>
      <p className="mt-1 text-base leading-relaxed text-[#4A5850]">{pick(item.desc, lang)}</p>
      <div className="mt-3"><ListenButton text={`${title}. ${pick(item.desc, lang)}`} testid={`tts-listen-tech-${item.id}`} /></div>
    </article>
  );
};

export const SchemesPanel = ({ tracks, onInterested }) => {
  const { t, content } = useApp();
  const trackedIds = new Set(tracks.map((x) => x.scheme_id));
  return (
    <section className="kb-card p-6 sm:p-7" data-testid="tech-schemes-section">
      <h2 className="font-display text-2xl sm:text-3xl text-[var(--kb-forest)] leading-snug">{t("schemesTitle")}</h2>
      <p className="mt-3 flex gap-2 rounded-2xl bg-[#FBEFD9] px-4 py-3 text-sm text-[#6B3A0F]" data-testid="schemes-sample-note">
        <Info className="w-4 h-4 shrink-0 mt-0.5" /> {t("sampleNote")}
      </p>
      <Tabs defaultValue="schemes" className="mt-5">
        <TabsList className="grid grid-cols-2 h-auto rounded-full bg-[var(--kb-sand)] p-1">
          <TabsTrigger value="schemes" data-testid="tab-schemes" className="rounded-full py-2.5 text-base font-semibold data-[state=active]:bg-[var(--kb-forest)] data-[state=active]:text-[var(--kb-cream)]">
            <Landmark className="w-4 h-4 mr-1.5" /> {t("tabSchemes")}
          </TabsTrigger>
          <TabsTrigger value="tech" data-testid="tab-tech" className="rounded-full py-2.5 text-base font-semibold data-[state=active]:bg-[var(--kb-forest)] data-[state=active]:text-[var(--kb-cream)]">
            <Cpu className="w-4 h-4 mr-1.5" /> {t("tabTech")}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="schemes" className="mt-4 grid gap-4">
          {content.schemes.map((s) => <SchemeCard key={s.id} s={s} tracked={trackedIds.has(s.id)} onInterested={onInterested} />)}
        </TabsContent>
        <TabsContent value="tech" className="mt-4 grid gap-4">
          {content.tech.map((x) => <TechCard key={x.id} item={x} />)}
        </TabsContent>
      </Tabs>
    </section>
  );
};
