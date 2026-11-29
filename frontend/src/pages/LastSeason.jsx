import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, ExternalLink, Loader2, Save } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { Chip } from "@/components/Bubbles";
import { Composer } from "@/components/Composer";
import { ListenButton } from "@/components/ListenButton";
import { useApp } from "@/context/AppContext";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { inr, pick } from "@/lib/i18n";

const STEPS = ["crops", "problems", "harvest", "price", "buyer", "buyer_name", "payment", "summary"];
const Q = { crops: "qlsCrops", problems: "qlsProblems", harvest: "qlsHarvest", price: "qlsPrice", buyer: "qlsBuyer", buyer_name: "qlsBuyerName", payment: "qlsPayment" };

const numInput = "w-full rounded-2xl border-2 border-[#E0D7C6] bg-[var(--kb-cream)] px-4 h-16 text-2xl font-semibold outline-none focus:border-[var(--kb-ochre)]";

const MspLine = ({ m }) => {
  const { t } = useApp();
  if (!m.sold_price) return null;
  return (
    <div className="mt-1 text-sm" data-testid={`ls-msp-${m.crop}`}>
      <span className="text-[#4A5850]">{t("lsYouSold", { price: inr(m.sold_price) })}.</span>{" "}
      {m.has_msp ? (
        <>
          <span className="font-semibold text-[var(--kb-forest)]">{t("lsMspWas", { msp: inr(m.msp), season: m.marketing_season })}</span>
          {m.gap != null && (
            <span className={`ml-1 font-semibold ${m.gap < 0 ? "text-[var(--kb-terracotta)]" : "text-[var(--kb-leaf)]"}`}>
              ({m.gap < 0 ? t("lsMspBelow", { gap: inr(-m.gap) }) : t("lsMspAbove", { gap: inr(m.gap) })})
            </span>
          )}{" "}
          <a href={m.source_url} target="_blank" rel="noreferrer" data-testid={`ls-msp-source-${m.crop}`}
            className="inline-flex items-center gap-1 text-[var(--kb-sage)] underline">
            {t("lsSourceLink")} <ExternalLink className="w-3 h-3" />
          </a>
        </>
      ) : (
        <span className="font-semibold text-[#8A4B12]">{t("lsMspNA")}</span>
      )}
    </div>
  );
};

export default function LastSeason() {
  const { t, lang, content, farmer } = useApp();
  const nav = useNavigate();
  const [idx, setIdx] = useState(0);
  const [a, setA] = useState({ crops: [], crops_raw: "", problems: [], problems_other: "", harvest_quintals: "", sell_price_per_quintal: "", buyer_type: "", buyer_name: "", payment_status: "" });
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(null);
  const topRef = useRef(null);
  const step = STEPS[idx];

  const cropOptions = useMemo(() => Object.keys(content.crops), [content]);
  const set = (k, v) => setA((x) => ({ ...x, [k]: v }));
  const toggle = (k, v) => setA((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((i) => i !== v) : [...x[k], v] }));

  const go = (d) => { setIdx((i) => Math.min(STEPS.length - 1, Math.max(0, i + d))); topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  const addCropsFromText = async (text) => {
    setBusy(true);
    try {
      const { data } = await api.post("/parse/field", { field: "crops", text });
      setA((x) => ({ ...x, crops: [...new Set([...x.crops, ...(data.crops || [])])], crops_raw: text }));
    } catch { toast.error(t("somethingWrong")); return false; }
    finally { setBusy(false); }
  };
  const addProblemOther = async (text) => { set("problems_other", text); set("problems", [...new Set([...a.problems, "other"])]); };

  const save = async () => {
    setBusy(true);
    try {
      const body = {
        crops: a.crops, crops_raw: a.crops_raw || null, problems: a.problems, problems_other: a.problems_other || null,
        harvest_quintals: a.harvest_quintals === "" ? null : Number(a.harvest_quintals),
        sell_price_per_quintal: a.sell_price_per_quintal === "" ? null : Number(a.sell_price_per_quintal),
        buyer_type: a.buyer_type || null, buyer_name: a.buyer_name || null, payment_status: a.payment_status || null, completed: true,
      };
      const { data } = await api.put(`/farmers/${farmer.id}/last-season`, body);
      setSaved(data);
      toast.success(t("lsSaved"));
    } catch { toast.error(t("somethingWrong")); }
    finally { setBusy(false); }
  };

  const cropLabel = (c) => (content.crops[c] ? pick(content.crops[c].name, lang) : c);
  const Heading = ({ k }) => (
    <div className="mb-5">
      <h1 className="font-display text-3xl sm:text-4xl text-[var(--kb-forest)] leading-snug">{t(k)}</h1>
      <div className="mt-3"><ListenButton text={t(k)} testid={`tts-listen-${step}`} /></div>
    </div>
  );

  // ---- saved summary view ----
  if (saved) {
    const r = saved.record;
    const rows = [
      [t("qlsCrops"), r.crops.map(cropLabel).join(", ") || r.crops_raw || t("lsNotGiven")],
      [t("qlsProblems"), r.problems.length ? r.problems.map((p) => t(`pr_${p}`)).join(", ") : t("lsNoProblems")],
      [t("lsFldHarvest"), r.harvest_quintals != null ? `${inr(r.harvest_quintals)} ${t("lsQuintals")}` : t("lsNotGiven")],
      [t("lsFldPrice"), r.sell_price_per_quintal != null ? `₹${inr(r.sell_price_per_quintal)} / ${t("lsQuintals")}` : t("lsNotGiven")],
      [t("lsFldBuyer"), r.buyer_type ? t(`by_${r.buyer_type}`) : t("lsNotGiven")],
      [t("lsFldBuyerName"), r.buyer_name || t("lsNotGiven")],
      [t("lsFldPayment"), r.payment_status ? t(`pay_${r.payment_status}`) : t("lsNotGiven")],
    ];
    return (
      <main className="min-h-screen bg-[var(--kb-cream)]" data-testid="last-season-saved-page">
        <div className="mx-auto max-w-2xl px-5 pb-10">
          <TopBar back="/dashboard" />
          <div className="kb-card p-6 kb-rise" data-testid="ls-summary-card">
            <h1 className="font-display text-3xl text-[var(--kb-forest)]">{t("lsSummaryTitle")}</h1>
            <div className="mt-4 grid gap-3">
              {rows.map(([l, v]) => (
                <div key={l} className="flex justify-between gap-4 border-b border-[#EDE4D3] pb-2">
                  <span className="text-sm font-semibold text-[#708277]">{l}</span>
                  <span className="text-base text-[#1A241E] text-right">{v}</span>
                </div>
              ))}
            </div>
            {saved.msp.length > 0 && (
              <div className="mt-5 rounded-2xl bg-[var(--kb-sand)] p-4" data-testid="ls-msp-block">
                {saved.msp.map((m) => (
                  <div key={m.crop} className="mb-2 last:mb-0">
                    <p className="font-semibold text-[var(--kb-forest)]">{cropLabel(m.crop)}</p>
                    {m.sold_price ? <MspLine m={m} /> : <p className="text-sm text-[#708277]">{t("lsNoCropPrice")}</p>}
                  </div>
                ))}
              </div>
            )}
            <button onClick={() => nav("/dashboard")} data-testid="ls-done-button"
              className="kb-press mt-6 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--kb-forest)] text-[var(--kb-cream)] h-14 text-lg font-semibold">
              <Check className="w-5 h-5" /> {t("navMyFarm")}
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--kb-cream)]" data-testid="last-season-page">
      <div className="mx-auto max-w-2xl px-5 pb-28" ref={topRef}>
        <TopBar back="/dashboard" />
        <div className="flex items-center justify-between gap-3 mb-4">
          <p className="kb-eyebrow text-[var(--kb-sage)]">{t("lsNavTitle")}</p>
          <button onClick={() => nav("/dashboard")} data-testid="ls-finish-later-button" className="text-sm font-semibold text-[#708277] underline">{t("lsFinishLater")}</button>
        </div>
        <div className="mb-6 h-1.5 rounded-full bg-[#E0D7C6] overflow-hidden">
          <span className="block h-full bg-[var(--kb-leaf)] transition-[width] duration-500" style={{ width: `${((idx + 1) / STEPS.length) * 100}%` }} />
        </div>
        {step !== "summary" && <p className="mb-2 text-sm font-semibold text-[#708277]" data-testid="ls-step-count">{t("lsStepOf", { n: idx + 1, total: STEPS.length - 1 })}</p>}

        {step === "crops" && (
          <div className="kb-rise" data-testid="ls-step-crops">
            <Heading k="qlsCrops" />
            <p className="mb-3 text-base text-[#4A5850]">{t("qlsCropsSub")}</p>
            <div className="flex flex-wrap gap-2">
              {cropOptions.map((c) => <Chip key={c} testid={`ls-crop-${c}`} active={a.crops.includes(c)} onClick={() => toggle("crops", c)}>{cropLabel(c)}</Chip>)}
            </div>
            {a.crops.length > 0 && <p className="mt-3 text-sm text-[#708277]">{t("lsSelected")} <b>{a.crops.map(cropLabel).join(", ")}</b></p>}
            <div className="mt-4"><Composer onSubmit={addCropsFromText} busy={busy} testid="ls-crops" placeholder={t("lsCropsPh")} rows={2} /></div>
          </div>
        )}

        {step === "problems" && (
          <div className="kb-rise" data-testid="ls-step-problems">
            <Heading k="qlsProblems" />
            <p className="mb-3 text-base text-[#4A5850]">{t("qlsProblemsSub")}</p>
            <div className="flex flex-wrap gap-2">
              {content.last_season_options.problems.map((p) => <Chip key={p} testid={`ls-problem-${p}`} active={a.problems.includes(p)} onClick={() => toggle("problems", p)}>{t(`pr_${p}`)}</Chip>)}
            </div>
            <div className="mt-4"><Composer onSubmit={addProblemOther} busy={busy} testid="ls-problem-other" placeholder={t("lsOtherProblemPh")} rows={2} /></div>
          </div>
        )}

        {step === "harvest" && (
          <div className="kb-rise" data-testid="ls-step-harvest">
            <Heading k="qlsHarvest" />
            <div className="flex items-center gap-3">
              <input type="number" min="0" step="any" inputMode="decimal" value={a.harvest_quintals} onChange={(e) => set("harvest_quintals", e.target.value)} data-testid="ls-harvest-input" className={numInput} />
              <span className="text-lg font-semibold text-[#4A5850] shrink-0">{t("lsQuintals")}</span>
            </div>
          </div>
        )}

        {step === "price" && (
          <div className="kb-rise" data-testid="ls-step-price">
            <Heading k="qlsPrice" />
            <div className="flex items-center gap-3">
              <span className="text-2xl font-semibold text-[#4A5850]">₹</span>
              <input type="number" min="0" step="any" inputMode="decimal" value={a.sell_price_per_quintal} onChange={(e) => set("sell_price_per_quintal", e.target.value)} data-testid="ls-price-input" className={numInput} />
              <span className="text-base font-semibold text-[#4A5850] shrink-0">/ {t("lsQuintals")}</span>
            </div>
          </div>
        )}

        {step === "buyer" && (
          <div className="kb-rise" data-testid="ls-step-buyer">
            <Heading k="qlsBuyer" />
            <div className="grid sm:grid-cols-2 gap-2">
              {content.last_season_options.buyers.map((b) => (
                <button key={b} onClick={() => set("buyer_type", b)} data-testid={`ls-buyer-${b}`}
                  className={`kb-press text-left rounded-2xl border-2 px-4 py-3 text-base font-semibold ${a.buyer_type === b ? "border-[var(--kb-leaf)] bg-white" : "border-[#E0D7C6] bg-white/60"}`}>
                  {t(`by_${b}`)}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === "buyer_name" && (
          <div className="kb-rise" data-testid="ls-step-buyer-name">
            <Heading k="qlsBuyerName" />
            <input value={a.buyer_name} onChange={(e) => set("buyer_name", e.target.value)} data-testid="ls-buyer-name-input"
              className="w-full rounded-2xl border-2 border-[#E0D7C6] bg-[var(--kb-cream)] px-4 h-14 text-lg outline-none focus:border-[var(--kb-ochre)]" />
          </div>
        )}

        {step === "payment" && (
          <div className="kb-rise" data-testid="ls-step-payment">
            <Heading k="qlsPayment" />
            <div className="grid gap-2">
              {content.last_season_options.payment.map((p) => (
                <button key={p} onClick={() => set("payment_status", p)} data-testid={`ls-payment-${p}`}
                  className={`kb-press text-left rounded-2xl border-2 px-4 py-3 text-base font-semibold ${a.payment_status === p ? "border-[var(--kb-leaf)] bg-white" : "border-[#E0D7C6] bg-white/60"}`}>
                  {t(`pay_${p}`)}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === "summary" && (
          <div className="kb-rise kb-card p-6" data-testid="ls-step-summary">
            <h1 className="font-display text-3xl text-[var(--kb-forest)]">{t("lsSummaryTitle")}</h1>
            <p className="mt-2 text-base text-[#4A5850]">{t("lsSummarySub")}</p>
            <div className="mt-4 grid gap-2 text-base">
              <p><b>{t("qlsCrops")}:</b> {a.crops.map(cropLabel).join(", ") || a.crops_raw || t("lsNotGiven")}</p>
              <p><b>{t("qlsProblems")}:</b> {a.problems.length ? a.problems.map((p) => t(`pr_${p}`)).join(", ") : t("lsNoProblems")}</p>
              <p><b>{t("lsFldHarvest")}:</b> {a.harvest_quintals !== "" ? `${inr(a.harvest_quintals)} ${t("lsQuintals")}` : t("lsNotGiven")}</p>
              <p><b>{t("lsFldPrice")}:</b> {a.sell_price_per_quintal !== "" ? `₹${inr(a.sell_price_per_quintal)}` : t("lsNotGiven")}</p>
              <p><b>{t("lsFldBuyer")}:</b> {a.buyer_type ? t(`by_${a.buyer_type}`) : t("lsNotGiven")}{a.buyer_name ? ` — ${a.buyer_name}` : ""}</p>
              <p><b>{t("lsFldPayment")}:</b> {a.payment_status ? t(`pay_${a.payment_status}`) : t("lsNotGiven")}</p>
            </div>
          </div>
        )}
      </div>

      <div className="fixed bottom-0 inset-x-0 bg-gradient-to-t from-[var(--kb-cream)] via-[var(--kb-cream)] to-transparent pt-6 pb-4">
        <div className="mx-auto max-w-2xl px-5 flex items-center gap-3">
          {idx > 0 && (
            <button onClick={() => go(-1)} data-testid="ls-back-button" className="kb-press inline-flex items-center gap-2 rounded-full border-2 border-[#D6CBB5] bg-white px-5 h-14 font-semibold">
              <ArrowLeft className="w-5 h-5" /> {t("lsBack")}
            </button>
          )}
          {step === "summary" ? (
            <button onClick={save} disabled={busy} data-testid="ls-save-button" className="kb-press flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[var(--kb-forest)] text-[var(--kb-cream)] h-14 text-lg font-semibold">
              {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />} {t("lsSave")}
            </button>
          ) : (
            <button onClick={() => go(1)} data-testid="ls-next-button" className="kb-press flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[var(--kb-forest)] text-[var(--kb-cream)] h-14 text-lg font-semibold">
              {t("lsNext")} <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
