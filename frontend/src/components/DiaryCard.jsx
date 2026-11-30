import { useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, CalendarDays, Camera, CheckCircle2 } from "lucide-react";
import { Composer } from "@/components/Composer";
import { ListenButton } from "@/components/ListenButton";
import { useApp } from "@/context/AppContext";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { pick } from "@/lib/i18n";

const LOCALE = { en: "en-IN", hi: "hi-IN", mr: "mr-IN" };
const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const useEntryLabels = () => {
  const { t, lang, content } = useApp();
  return (e) => ({
    date: new Date(`${e.date}T00:00:00`).toLocaleDateString(LOCALE[lang], { day: "numeric", month: "short", year: "numeric" }),
    activity: t(`act_${e.activity}`),
    crop: e.crop ? pick(content.crops[e.crop]?.name, lang) : "—",
    stage: e.stage ? pick(content.lifecycle.find((s) => s.id === e.stage)?.name, lang) : t("stageUnknown"),
  });
};

const Meta = ({ label, value, testid }) => (
  <div>
    <p className="text-xs font-semibold uppercase tracking-wide text-[#708277]">{label}</p>
    <p className="text-base font-semibold text-[#1A241E]" data-testid={testid}>{value}</p>
  </div>
);

const Recorded = ({ entry }) => {
  const { t } = useApp();
  const l = useEntryLabels()(entry);
  return (
    <div className="mt-5 rounded-[18px] bg-[var(--kb-cream)] p-5 kb-rise" data-testid="diary-recorded-card">
      <p className="flex items-center gap-2 font-semibold text-[var(--kb-leaf)]"><CheckCircle2 className="w-5 h-5" /> {t("justRecorded")}</p>
      <p className="mt-2 text-sm text-[#708277]">{t("youWrote")}</p>
      <p className="text-lg leading-relaxed text-[#1A241E]" data-testid="diary-recorded-text">“{entry.text}”</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Meta label={t("activity")} value={l.activity} testid="diary-recorded-activity" />
        <Meta label={t("stage")} value={l.stage} testid="diary-recorded-stage" />
        <Meta label={t("crop")} value={l.crop} testid="diary-recorded-crop" />
        <Meta label={t("date")} value={l.date} testid="diary-recorded-date" />
      </div>
    </div>
  );
};

const EntryRow = ({ e }) => {
  const { t } = useApp();
  const l = useEntryLabels()(e);
  return (
    <li className="relative pl-6 pb-5 border-l-2 border-[#E0D7C6] last:pb-0" data-testid={`diary-entry-${e.id}`}>
      <span className="absolute -left-[7px] top-1.5 w-3 h-3 rounded-full bg-[var(--kb-ochre)]" />
      <p className="text-sm font-semibold text-[#708277]">{l.date} · {l.crop}</p>
      <p className="text-lg leading-relaxed text-[#1A241E]">{e.text || (e.backfilled ? t("diaryBackfilled") : "")}</p>
      <p className="mt-1 flex flex-wrap gap-2 text-sm">
        <span className="rounded-full bg-[#E3EFE6] px-2.5 py-0.5 font-semibold text-[var(--kb-forest)]">{l.activity}</span>
        {l.stage !== l.activity && <span className="rounded-full bg-[var(--kb-sand)] px-2.5 py-0.5 text-[#4A5850]">{l.stage}</span>}
      </p>
    </li>
  );
};

export const DiaryCard = ({ entries, onAdded }) => {
  const { t, lang, content, farmer } = useApp();
  const [date, setDate] = useState(today());
  const [last, setLast] = useState(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");
  const [prompt, setPrompt] = useState(null); // { text, date, target, missing, flexible }
  const shown = filter === "all" ? entries : entries.filter((e) => e.crop === farmer.selected_crop);
  const stageName = (nm) => pick(nm, lang);

  const post = async (extra) => {
    setBusy(true);
    try {
      const { data } = await api.post(`/farmers/${farmer.id}/diary`, { text: prompt?.text ?? extra.text, date: prompt?.date ?? extra.date, ...extra.body });
      if (data.status === "needs_confirmation") {
        setPrompt({ text: extra.text, date: extra.date, ...data });
        return;
      }
      setPrompt(null);
      setLast(data.entry);
      if (extra.body?.as_note) toast.success(t("diaryNoteSaved"));
      onAdded();
    } catch {
      toast.error(t("somethingWrong"));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const submit = (text) => post({ text, date, body: {} });
  const confirmYes = () => post({ body: { backfill: prompt.missing.map((m) => m.id) } });
  const saveAsNote = () => post({ body: { as_note: true } });

  return (
    <section className="rounded-[22px] overflow-hidden shadow-[0_24px_50px_-28px_rgba(27,59,43,0.7)]" data-testid="my-farm-diary-section">
      <div className="bg-[var(--kb-forest)] text-[var(--kb-cream)] p-6 sm:p-8 relative">
        <BookOpen className="absolute right-5 top-5 w-24 h-24 text-white/5" />
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--kb-wheat)]"><BookOpen className="w-4 h-4" /> {t("diaryTitle")}</p>
        <h2 className="mt-2 font-display text-3xl sm:text-4xl leading-snug">{t("diaryPrompt")}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <ListenButton text={t("diaryPrompt")} dark testid="tts-listen-diary-prompt" />
          <Link to="/check" data-testid="diary-check-crop-button"
            className="kb-press inline-flex items-center gap-2 rounded-full bg-[var(--kb-wheat)] text-[var(--kb-forest)] px-3.5 py-1.5 text-sm font-semibold min-h-[38px]">
            <Camera className="w-4 h-4" /> {t("dgCta")}
          </Link>
        </div>
        <div className="mt-5">
          <Composer onSubmit={submit} busy={busy} testid="diary" placeholder={t("diaryPh")} dark rows={2} />
        </div>
        <label className="mt-3 inline-flex items-center gap-2 text-base">
          <CalendarDays className="w-5 h-5 text-[var(--kb-wheat)]" /> {t("activityDate")}
          <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value || today())} data-testid="diary-date-input"
            className="rounded-xl bg-white/10 border border-white/20 px-3 h-10 text-[var(--kb-cream)] [color-scheme:dark]" />
        </label>
        {prompt && (
          <div className="mt-5 rounded-[18px] bg-[var(--kb-cream)] p-5 kb-rise" data-testid="diary-prereq-prompt">
            <p className="font-semibold text-[var(--kb-forest)]">{t("diaryPrereqTitle")}</p>
            <p className="mt-1 text-lg leading-relaxed text-[#1A241E]" data-testid="diary-prereq-question">
              {t("diaryPrereqQ", { missing: prompt.missing.map((m) => stageName(m.name)).join(", "), target: stageName(prompt.target.name) })}
            </p>
            {prompt.flexible && <p className="mt-2 text-sm text-[#6B3A0F] bg-[#FBEFD9] rounded-xl px-3 py-2">{t("diaryPrereqFlexHint")}</p>}
            <div className="mt-3"><ListenButton text={t("diaryPrereqQ", { missing: prompt.missing.map((m) => stageName(m.name)).join(", "), target: stageName(prompt.target.name) })} testid="tts-listen-prereq" /></div>
            <div className="mt-4 flex flex-col gap-2">
              <button onClick={confirmYes} disabled={busy} data-testid="diary-prereq-yes" className="kb-press rounded-full bg-[var(--kb-forest)] text-[var(--kb-cream)] h-12 px-5 font-semibold text-left inline-flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 shrink-0" /> {t("diaryPrereqYes")}
              </button>
              <button onClick={saveAsNote} disabled={busy} data-testid="diary-prereq-no" className="kb-press rounded-full border-2 border-[#D6CBB5] bg-white h-12 px-5 font-semibold text-left">
                {t("diaryPrereqNo")}
              </button>
              <button onClick={saveAsNote} disabled={busy} data-testid="diary-prereq-else" className="kb-press rounded-full border-2 border-[#D6CBB5] bg-white h-12 px-5 font-semibold text-left">
                {t("diaryPrereqElse")}
              </button>
            </div>
          </div>
        )}
        {last && !prompt && <Recorded entry={last} />}
      </div>
      <div className="bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="font-display text-2xl text-[var(--kb-forest)]">{t("entriesTitle")}</h3>
            <p className="text-sm text-[#708277]" data-testid="diary-count">{t("entriesCount", { n: shown.length })}</p>
          </div>
          <div className="flex gap-1 rounded-full bg-[var(--kb-sand)] p-1">
            {["all", "current"].map((f) => (
              <button key={f} onClick={() => setFilter(f)} data-testid={`diary-filter-${f}`}
                className={`rounded-full px-4 h-10 text-sm font-semibold ${filter === f ? "bg-white text-[var(--kb-forest)] shadow-sm" : "text-[#4A5850]"}`}>
                {t(f === "all" ? "filterAll" : "filterCurrent")}
              </button>
            ))}
          </div>
        </div>
        {shown.length === 0 ? (
          <p className="text-base text-[#4A5850]" data-testid="diary-empty">{t("noEntries")}</p>
        ) : (
          <ol className="max-h-[520px] overflow-y-auto pr-2" data-testid="diary-entries-list">
            {shown.map((e) => <EntryRow key={e.id} e={e} />)}
          </ol>
        )}
      </div>
    </section>
  );
};
