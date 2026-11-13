import { useState } from "react";
import { Check, ClipboardList, Info, X } from "lucide-react";
import { toast } from "sonner";
import { Composer } from "@/components/Composer";
import { useApp } from "@/context/AppContext";
import { api } from "@/lib/api";
import { pick } from "@/lib/i18n";

const FLOW = ["interested", "checking_eligibility", "documents_pending", "documents_submitted", "application_submitted", "awaiting_response"];

const Stepper = ({ status }) => {
  const { t } = useApp();
  const final = status === "approved" || status === "rejected";
  const idx = final ? FLOW.length : FLOW.indexOf(status);
  return (
    <div className="mt-3">
      <div className="flex gap-1">
        {[...FLOW, "final"].map((s, i) => (
          <span key={s} className={`h-2 flex-1 rounded-full ${i < idx || (final && i === FLOW.length) ? (status === "rejected" && i === FLOW.length ? "bg-[var(--kb-terracotta)]" : "bg-[var(--kb-leaf)]") : i === idx ? "bg-[var(--kb-ochre)]" : "bg-[#E0D7C6]"}`} />
        ))}
      </div>
      <p className="mt-1 text-xs text-[#708277]">{t("st_interested")} → … → {t("st_approved")} / {t("st_rejected")}</p>
    </div>
  );
};

const TrackCard = ({ track, onUpdated }) => {
  const { t, lang, farmer, content } = useApp();
  const scheme = content.schemes.find((s) => s.id === track.scheme_id);
  const [suggest, setSuggest] = useState(null);
  const [noMatch, setNoMatch] = useState(false);
  const [busy, setBusy] = useState(false);

  const interpret = async (text) => {
    setBusy(true);
    try {
      const { data } = await api.post(`/farmers/${farmer.id}/schemes/${track.id}/interpret`, { text });
      setNoMatch(!data.suggested_status);
      setSuggest(data.suggested_status ? { status: data.suggested_status, note: text } : null);
    } catch {
      toast.error(t("somethingWrong"));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const apply = async () => {
    setBusy(true);
    try {
      await api.patch(`/farmers/${farmer.id}/schemes/${track.id}`, suggest);
      toast.success(t("statusUpdated"));
      setSuggest(null);
      setNoMatch(false);
      onUpdated();
    } catch {
      toast.error(t("somethingWrong"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="rounded-3xl border border-[#E0D7C6] bg-white p-5" data-testid={`tracker-card-${track.scheme_id}`}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-xl font-bold text-[var(--kb-forest)] leading-snug">{pick(scheme?.name, lang)}</h3>
        <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-bold ${track.status === "rejected" ? "bg-[#F6E1D8] text-[#8C3A1C]" : track.status === "approved" ? "bg-[#E3EFE6] text-[var(--kb-forest)]" : "bg-[#FBEFD9] text-[#8A4B12]"}`} data-testid={`tracker-status-${track.scheme_id}`}>
          {t(`st_${track.status}`)}
        </span>
      </div>
      <Stepper status={track.status} />
      <div className="mt-4 grid gap-3 text-base">
        <div><p className="font-semibold">{t("nextAction")}</p><p className="text-[#4A5850]" data-testid={`tracker-next-action-${track.scheme_id}`}>{t(`na_${track.status}`)}</p></div>
        <div><p className="font-semibold">{t("documents")}</p><p className="text-[#4A5850]">{pick(scheme?.documents, lang).join(", ")}</p></div>
        <div><p className="font-semibold">{t("deadline")}</p><p className="text-[#4A5850]">{scheme?.deadline || t("deadlineNA")}</p></div>
      </div>
      <div className="mt-4">
        <Composer onSubmit={interpret} busy={busy} testid={`tracker-${track.scheme_id}`} placeholder={t("updatePh")} rows={2} />
      </div>
      {suggest && (
        <div className="mt-3 rounded-2xl bg-[var(--kb-cream)] border border-[var(--kb-ochre)]/40 p-4 kb-rise" data-testid={`tracker-suggestion-${track.scheme_id}`}>
          <p className="text-base font-semibold">{t("suggestion", { status: t(`st_${suggest.status}`) })}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={apply} disabled={busy} data-testid={`tracker-confirm-${track.scheme_id}-button`} className="kb-press inline-flex items-center gap-2 rounded-full bg-[var(--kb-forest)] text-[var(--kb-cream)] px-5 h-11 font-semibold">
              <Check className="w-4 h-4" /> {t("yesUpdate")}
            </button>
            <button onClick={() => setSuggest(null)} data-testid={`tracker-cancel-${track.scheme_id}-button`} className="kb-press inline-flex items-center gap-2 rounded-full border border-[#D6CBB5] bg-white px-5 h-11 font-semibold">
              <X className="w-4 h-4" /> {t("cancel")}
            </button>
          </div>
        </div>
      )}
      {noMatch && <p className="mt-3 text-base font-semibold text-[var(--kb-terracotta)]" data-testid={`tracker-not-understood-${track.scheme_id}`}>{t("notUnderstood")}</p>}
      <label className="mt-3 flex items-center gap-2 text-sm text-[#4A5850]">
        {t("orChoose")}
        <select
          value=""
          onChange={(e) => e.target.value && setSuggest({ status: e.target.value, note: null })}
          data-testid={`tracker-status-select-${track.scheme_id}`}
          className="rounded-xl border border-[#D6CBB5] bg-white px-3 h-10 text-base"
        >
          <option value="">—</option>
          {content.statuses.filter((s) => s !== track.status).map((s) => <option key={s} value={s}>{t(`st_${s}`)}</option>)}
        </select>
      </label>
    </article>
  );
};

export const SchemeTracker = ({ tracks, onUpdated }) => {
  const { t } = useApp();
  return (
    <section className="kb-card p-6 sm:p-7" data-testid="scheme-tracker-section">
      <h2 className="flex items-center gap-2 font-display text-2xl text-[var(--kb-forest)]"><ClipboardList className="w-6 h-6" /> {t("trackerTitle")}</h2>
      <p className="mt-2 flex gap-2 text-sm text-[#708277]"><Info className="w-4 h-4 shrink-0 mt-0.5" /> {t("trackerNote")}</p>
      <div className="mt-4 grid gap-4">
        {tracks.length === 0 ? (
          <p className="text-base text-[#4A5850]" data-testid="tracker-empty">{t("trackerEmpty")}</p>
        ) : (
          tracks.map((tr) => <TrackCard key={tr.id} track={tr} onUpdated={onUpdated} />)
        )}
      </div>
    </section>
  );
};
