import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Loader2 } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { AssistantBubble, Chip, UserBubble } from "@/components/Bubbles";
import { Composer } from "@/components/Composer";
import { OnboardingHeader } from "@/components/OnboardingHeader";
import { useApp } from "@/context/AppContext";
import { api } from "@/lib/api";
import { toast } from "sonner";

const nextPhase = (d) => {
  if (!d.name) return "name";
  if (d.location_status === "unknown" || !d.location_status) return "location";
  if (d.location_status === "supported" && !d.village) return "village";
  return "confirm";
};
const PHASE_MSG = { name: "followName", location: "followLocation", village: "followVillage", confirm: "understoodTitle" };

const Field = ({ label, value, onChange, id }) => (
  <label className="block">
    <span className="text-sm font-semibold text-[#4A5850]">{label}</span>
    <input
      value={value || ""}
      onChange={(e) => onChange(e.target.value)}
      data-testid={`confirm-${id}-input`}
      className="mt-1 w-full rounded-2xl border-2 border-[#E0D7C6] bg-[var(--kb-cream)] px-4 h-12 text-lg outline-none focus:border-[var(--kb-ochre)]"
    />
  </label>
);

const ConfirmCard = ({ data, setData, onConfirm, busy, error }) => {
  const { t } = useApp();
  const set = (k) => (v) => setData((d) => ({ ...d, [k]: v }));
  return (
    <div className="kb-card p-5 sm:p-6 kb-rise" data-testid="intro-confirm-card">
      <p className="text-base text-[#4A5850]">{t("checkDetails")}</p>
      <div className="mt-4 grid sm:grid-cols-2 gap-3">
        <Field id="name" label={t("fName")} value={data.name} onChange={set("name")} />
        <Field id="village" label={t("fVillage")} value={data.village} onChange={set("village")} />
        <Field id="taluka" label={t("fTaluka")} value={data.taluka} onChange={set("taluka")} />
        <Field id="district" label={t("fDistrict")} value={data.district} onChange={set("district")} />
      </div>
      <p className="mt-3 text-base text-[#4A5850]" data-testid="confirm-state">
        {t("fState")}: <b>{data.state || t("notGiven")}</b>
      </p>
      {error && <p className="mt-3 font-semibold text-[var(--kb-terracotta)]" data-testid="intro-confirm-error">{error}</p>}
      <button
        onClick={onConfirm}
        disabled={busy}
        data-testid="intro-confirm-button"
        className="kb-press mt-5 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--kb-forest)] text-[var(--kb-cream)] h-14 text-lg font-semibold"
      >
        {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />} {t("confirm")}
      </button>
    </div>
  );
};

export default function AboutYou() {
  const { t, content, updateFarmer } = useApp();
  const nav = useNavigate();
  const [msgs, setMsgs] = useState([{ role: "a", key: "introAsk" }]);
  const [phase, setPhase] = useState("intro");
  const [data, setData] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, phase]);

  const advance = (d, extraKey) => {
    const np = nextPhase(d);
    setData(d);
    setPhase(np);
    setMsgs((m) => [...m, { role: "a", key: extraKey && np === "location" ? extraKey : PHASE_MSG[np] }]);
  };

  const submit = async (text) => {
    setMsgs((m) => [...m, { role: "u", text }]);
    setBusy(true);
    try {
      if (phase === "intro") {
        const { data: r } = await api.post("/parse/intro", { text });
        const d = { ...data };
        ["name", "village", "taluka", "district", "state"].forEach((k) => { if (r[k]) d[k] = r[k]; });
        d.location_status = r.location_status;
        advance(d);
      } else if (phase === "name" || phase === "village") {
        const { data: r } = await api.post("/parse/field", { field: phase, text });
        const d = { ...data, [phase]: r.value };
        if (r.location?.status === "supported" && r.location.taluka && !d.taluka) d.taluka = r.location.taluka;
        advance(d);
      } else if (phase === "location") {
        const { data: r } = await api.post("/parse/field", { field: "location", text });
        const d = { ...data, location_status: r.status };
        if (r.status !== "unknown") Object.assign(d, { taluka: r.taluka || data.taluka, district: r.district, state: r.state });
        if (r.status === "supported" && !d.village && r.town) d.village = r.town;
        advance(d, "followLocationAgain");
      }
    } catch {
      toast.error(t("somethingWrong"));
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    setError("");
    if (!data.name?.trim()) return setError(t("nameRequired"));
    setBusy(true);
    try {
      const { data: loc } = await api.post("/location/validate", { taluka: data.taluka || null, district: data.district || null });
      if (loc.status === "unknown") return setError(t("locUnknownEdit"));
      if (loc.status === "supported" && !data.village?.trim()) return setError(t("villageRequired"));
      const f = await updateFarmer({
        name: data.name.trim(), village: data.village?.trim() || "", taluka: data.taluka?.trim() || "",
        district: data.district?.trim() || "", step: loc.status === "supported" ? "farm" : undefined,
      });
      nav(f.step === "outside" ? "/coming-soon" : "/farm");
    } catch (e) {
      setError(t(e?.response?.status === 403 ? "locUnknownEdit" : "somethingWrong"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--kb-cream)]" data-testid="about-you-page">
      <div className="mx-auto max-w-2xl px-5 pb-10">
        <TopBar />
        <OnboardingHeader step={1} progress={{ intro: 0.15, name: 0.4, location: 0.6, village: 0.75, confirm: 0.95 }[phase]} />
        <div className="space-y-5 mt-2" data-testid="intro-chat">
          <AssistantBubble text={t("introGreet")} listenId="tts-listen-intro-greet" />
          {msgs.map((m, i) =>
            m.role === "a" ? (
              <AssistantBubble key={i} text={t(m.key)} testid={`assistant-msg-${m.key}`} listenId={`tts-listen-msg-${i}`} />
            ) : (
              <UserBubble key={i} text={m.text} />
            ),
          )}
          {phase === "location" && content && (
            <div className="pl-12" data-testid="taluka-chips">
              <p className="mb-2 text-sm font-semibold text-[#4A5850]">{t("nashikTalukas")}</p>
              <div className="flex flex-wrap gap-2">
                {content.talukas.map((tk) => (
                  <Chip key={tk} testid={`taluka-chip-${tk.toLowerCase()}`} onClick={() => submit(tk)}>{tk}</Chip>
                ))}
              </div>
            </div>
          )}
          {phase === "confirm" && <ConfirmCard data={data} setData={setData} onConfirm={confirm} busy={busy} error={error} />}
          <div ref={endRef} />
        </div>
        {phase !== "confirm" && (
          <div className="sticky bottom-0 pt-4 pb-4 bg-gradient-to-t from-[var(--kb-cream)] via-[var(--kb-cream)] to-transparent mt-4">
            <Composer onSubmit={submit} busy={busy} testid="intro" placeholder={phase === "intro" ? t("introPlaceholder") : ""} />
          </div>
        )}
      </div>
    </main>
  );
}
