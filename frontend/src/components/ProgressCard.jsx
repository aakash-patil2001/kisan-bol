import { Check, Compass, Info } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ListenButton } from "@/components/ListenButton";
import { DemoBadge } from "@/components/Loader";
import { useApp } from "@/context/AppContext";
import { pick } from "@/lib/i18n";

const WhatNext = ({ progress }) => {
  const { t, lang, content } = useApp();
  const stage = content.lifecycle.find((s) => s.id === progress.next);
  const crop = pick(content.crops[progress.crop]?.name, lang);
  const text = stage ? t("nextIs", { stage: pick(stage.name, lang), tip: pick(stage.tip, lang) }) : t("nextNone", { crop });
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button data-testid="progress-tracker-what-next-button" className="kb-press mt-5 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--kb-terracotta)] hover:bg-[#B24E2A] text-white h-14 text-lg font-semibold">
          <Compass className="w-5 h-5" /> {t("whatNext")}
        </button>
      </DialogTrigger>
      <DialogContent className="bg-[var(--kb-cream)] rounded-3xl max-w-[92vw] sm:max-w-lg" data-testid="what-next-dialog">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-[var(--kb-forest)] text-left">{t("nextTitle")}</DialogTitle>
        </DialogHeader>
        <p className="text-xl leading-relaxed text-[#1A241E]" data-testid="what-next-text">{text}</p>
        <div><ListenButton text={text} testid="tts-listen-what-next" /></div>
        <p className="text-sm text-[#6B3A0F] bg-[#FBEFD9] rounded-2xl px-4 py-3">{t("nextNoDates")}</p>
      </DialogContent>
    </Dialog>
  );
};

export const ProgressCard = ({ progress }) => {
  const { t, lang, content } = useApp();
  if (!progress) return null;
  const name = (id) => pick(content.lifecycle.find((s) => s.id === id)?.name, lang);
  return (
    <section className="kb-card p-6 sm:p-7" data-testid="progress-tracker-section">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="font-display text-2xl text-[var(--kb-forest)]">{t("progressTitle")}</h2>
        <DemoBadge testid="progress-illustrative-badge"><Info className="w-3.5 h-3.5" /> {t("demo")}</DemoBadge>
      </div>
      <p className="mt-4 text-sm font-semibold text-[#708277]">{t("currentStage")}</p>
      <p className="font-display text-3xl text-[var(--kb-leaf)]" data-testid="progress-current-stage">{progress.current ? name(progress.current) : t("notStarted")}</p>
      <div className="mt-4 h-3 rounded-full bg-[var(--kb-sand)] overflow-hidden" role="progressbar" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-gradient-to-r from-[var(--kb-leaf)] to-[var(--kb-sage)] transition-[width] duration-700" style={{ width: `${progress.percent}%` }} />
      </div>
      <p className="mt-2 text-base text-[#4A5850]" data-testid="progress-percent">
        {progress.percent}% · {t("stagesDone", { done: progress.completed.length, total: progress.stages.length })}
      </p>
      <ol className="mt-5 grid gap-2" data-testid="progress-stage-list">
        {progress.stages.map((s) => {
          const done = progress.completed.includes(s);
          const isNext = progress.next === s;
          return (
            <li key={s} data-testid={`progress-stage-${s}`} className={`flex items-center gap-3 rounded-2xl px-3 py-2 ${isNext ? "bg-[#FBEFD9]" : ""}`}>
              <span className={`grid place-items-center w-7 h-7 rounded-full border-2 shrink-0 ${done ? "bg-[var(--kb-leaf)] border-[var(--kb-leaf)] text-white" : isNext ? "border-[var(--kb-ochre)]" : "border-[#D6CBB5]"}`}>
                {done && <Check className="w-4 h-4" />}
              </span>
              <span className={`text-base ${done ? "font-semibold text-[var(--kb-forest)]" : "text-[#4A5850]"}`}>{name(s)}</span>
              <span className="ml-auto text-xs font-semibold text-[#708277]">{done ? t("completed") : isNext ? t("upcoming") : ""}</span>
            </li>
          );
        })}
      </ol>
      <WhatNext progress={progress} />
      <p className="mt-4 text-sm text-[#708277] leading-relaxed">{t("illustrative")}</p>
    </section>
  );
};
