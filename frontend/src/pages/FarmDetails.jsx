import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Loader2, RotateCcw } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { AssistantBubble, Chip, UserBubble } from "@/components/Bubbles";
import { Composer } from "@/components/Composer";
import { FarmSummary } from "@/components/FarmSummary";
import { useApp } from "@/context/AppContext";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { inr, pick } from "@/lib/i18n";

export const STEPS = ["land", "crops", "irrigation", "sowing", "budget", "other"];
const Q = { land: "qLand", crops: "qCrops", irrigation: "qIrrigation", sowing: "qSowing", budget: "qBudget", other: "qOther" };
const PH = { land: "landPh", crops: "cropsPh", irrigation: "irrigationPh", sowing: "sowingPh", budget: "budgetPh", other: "otherPh" };
const QUICK = { irrigation: ["well", "borewell", "canal", "drip", "sprinkler", "rainfed"], sowing: ["kharif", "rabi", "summer"] };

export const acresOf = (land) => (land ? (land.unit === "acres" ? land.value : land.value * 2.471) : null);

export const useFormat = () => {
  const { t, content, lang } = useApp();
  return (step, v) => {
    if (step === "land") return `${v.value} ${t(v.unit)}`;
    if (step === "crops") return v.crops?.length ? v.crops.map((c) => (content.crops[c] ? pick(content.crops[c].name, lang) : c[0].toUpperCase() + c.slice(1))).join(", ") : v.raw;
    if (step === "irrigation") return v.types?.length ? v.types.map((x) => t(`irr_${x}`)).join(", ") : v.raw;
    if (step === "sowing") {
      const s = v.season ? t(`season_${v.season}`) : "";
      return s && !v.raw.toLowerCase().includes(s.toLowerCase()) ? `${v.raw} · ${s}` : v.raw;
    }
    if (step === "budget") return `₹${inr(v)}`;
    return v || t("noneSaid");
  };
};

const GotIt = ({ step, value, active, onYes, onNo }) => {
  const { t } = useApp();
  const fmt = useFormat();
  const text = `${t("gotIt")} ${fmt(step, value)}`;
  return (
    <AssistantBubble text={text} testid={`farm-understood-${step}`} listenId={`tts-listen-understood-${step}`}>
      {active && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={onYes} data-testid={`farm-confirm-${step}-button`} className="kb-press inline-flex items-center gap-2 rounded-full bg-[var(--kb-forest)] text-[var(--kb-cream)] px-5 h-12 font-semibold">
            <Check className="w-5 h-5" /> {t("yesCorrect")}
          </button>
          <button onClick={onNo} data-testid={`farm-retype-${step}-button`} className="kb-press inline-flex items-center gap-2 rounded-full border-2 border-[#D6CBB5] bg-white px-5 h-12 font-semibold">
            <RotateCcw className="w-4 h-4" /> {t("typeAgain")}
          </button>
        </div>
      )}
    </AssistantBubble>
  );
};

export default function FarmDetails() {
  const { t, farmer } = useApp();
  const [msgs, setMsgs] = useState([{ role: "a", key: "farmIntro", vars: { name: farmer.name } }, { role: "a", key: "qLand" }]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [pending, setPending] = useState(null);
  const [choice, setChoice] = useState(null);
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);
  const step = STEPS[idx];
  const done = idx >= STEPS.length;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, choice, done]);

  const say = (key, vars) => setMsgs((m) => [...m, { role: "a", key, vars }]);
  const got = (s, value) => {
    setChoice(null);
    setPending({ step: s, value });
    setMsgs((m) => [...m, { role: "got", step: s, value }]);
  };
  const acceptValue = (s, value) => {
    setAnswers((a) => ({ ...a, [s]: value }));
    setPending(null);
    setChoice(null);
    const n = STEPS.indexOf(s) + 1;
    setIdx(n);
    if (n < STEPS.length) say(Q[STEPS[n]]);
  };
  const reject = () => {
    setPending(null);
    setChoice(null);
    say(Q[step]);
  };

  const handle = async (text) => {
    if (pending || done) return false;
    setMsgs((m) => [...m, { role: "u", text }]);
    if (step === "other") return got("other", text);
    setBusy(true);
    try {
      const { data: r } = await api.post("/parse/field", { field: step, text, context: { land_acres: acresOf(answers.land) } });
      if (step === "land") {
        if (["no_number", "non_positive", "guntha"].includes(r.issue)) return say(`issue_${r.issue}`);
        if (r.issue === "missing_unit") {
          say("issue_missing_unit", { value: r.value });
          return setChoice({ type: "unit", value: r.value });
        }
        if (r.issue) say(`issue_${r.issue}`, { value: r.value, unit: t(r.unit) });
        return got("land", { value: r.value, unit: r.unit });
      }
      if (step === "budget") {
        if (r.issue === "no_number" || r.issue === "non_positive") return say(`issue_budget_${r.issue}`);
        if (r.issue) {
          say(`issue_${r.issue}`, { amount: inr(r.amount) });
          return setChoice({ type: "budget", amount: r.amount, options: r.options });
        }
        return got("budget", r.amount);
      }
      if (step === "sowing") {
        if (r.issue) return say("issue_sowing_none");
        return got("sowing", { months: r.months, season: r.season, raw: r.raw });
      }
      if (r.issue) say(`issue_${step}_none`, { raw: r.raw });
      return got(step, step === "crops" ? { crops: r.crops, raw: r.raw } : { types: r.types, raw: r.raw });
    } catch {
      toast.error(t("somethingWrong"));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--kb-cream)]" data-testid="farm-details-page">
      <div className="mx-auto max-w-2xl px-5 pb-10">
        <TopBar />
        <div className="flex gap-1.5 mb-4" data-testid="farm-step-indicator">
          {STEPS.map((s, i) => (
            <span key={s} className={`h-1.5 flex-1 rounded-full ${i < idx ? "bg-[var(--kb-leaf)]" : i === idx ? "bg-[var(--kb-ochre)]" : "bg-[#E0D7C6]"}`} />
          ))}
        </div>
        <div className="space-y-4">
          {msgs.map((m, i) => {
            if (m.role === "u") return <UserBubble key={i} text={m.text} />;
            if (m.role === "got")
              return (
                <GotIt key={i} step={m.step} value={m.value} active={pending && i === msgs.length - 1}
                  onYes={() => acceptValue(pending.step, pending.value)} onNo={reject} />
              );
            return <AssistantBubble key={i} text={t(m.key, m.vars)} testid={`assistant-msg-${m.key}`} listenId={`tts-listen-farm-${i}`} />;
          })}
          {choice?.type === "unit" && (
            <div className="pl-12 flex flex-wrap gap-2" data-testid="farm-unit-choice">
              <Chip testid="unit-chip-acres" onClick={() => got("land", { value: choice.value, unit: "acres" })}>{choice.value} {t("acres")}</Chip>
              <Chip testid="unit-chip-hectares" onClick={() => got("land", { value: choice.value, unit: "hectares" })}>{choice.value} {t("hectares")}</Chip>
            </div>
          )}
          {choice?.type === "budget" && (
            <div className="pl-12 flex flex-wrap gap-2" data-testid="farm-budget-choice">
              {choice.options.map((o) => (
                <Chip key={o} testid={`budget-option-${o}`} onClick={() => acceptValue("budget", o)}>₹{inr(o)}</Chip>
              ))}
              <Chip testid="budget-keep-as-typed" onClick={() => acceptValue("budget", choice.amount)}>{t("keepAsTyped", { amount: inr(choice.amount) })}</Chip>
              <Chip testid="budget-type-again" onClick={reject}>{t("typeAgain")}</Chip>
            </div>
          )}
          {done && <FarmSummary answers={answers} />}
          <div ref={endRef} />
        </div>
        {!done && !pending && !choice && (
          <div className="sticky bottom-0 pt-4 pb-4 mt-4 bg-gradient-to-t from-[var(--kb-cream)] via-[var(--kb-cream)] to-transparent">
            {QUICK[step] && (
              <div className="flex flex-wrap gap-2 mb-3" data-testid={`farm-quick-${step}`}>
                {QUICK[step].map((q) => (
                  <Chip key={q} testid={`quick-${step}-${q}`} onClick={() => handle(t(step === "sowing" ? `season_${q}` : `irr_${q}`))}>
                    {t(step === "sowing" ? `season_${q}` : `irr_${q}`)}
                  </Chip>
                ))}
              </div>
            )}
            {step === "other" && (
              <button onClick={() => acceptValue("other", "")} data-testid="farm-skip-other-button" className="kb-press mb-3 rounded-full border-2 border-[#D6CBB5] bg-white px-5 h-11 font-semibold">
                {t("skip")}
              </button>
            )}
            <Composer key={step} onSubmit={handle} busy={busy} testid="farm" placeholder={t(PH[step])} rows={2} />
          </div>
        )}
        {busy && <Loader2 className="mx-auto mt-2 w-5 h-5 animate-spin text-[var(--kb-leaf)]" />}
      </div>
    </main>
  );
}
