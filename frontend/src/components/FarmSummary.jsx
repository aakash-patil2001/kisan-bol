import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Save } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { api } from "@/lib/api";

const Row = ({ label, children }) => (
  <label className="block">
    <span className="text-sm font-semibold text-[#4A5850]">{label}</span>
    <div className="mt-1 flex gap-2">{children}</div>
  </label>
);
const inputCls = "w-full rounded-2xl border-2 border-[#E0D7C6] bg-[var(--kb-cream)] px-4 h-12 text-lg outline-none focus:border-[var(--kb-ochre)]";

export const FarmSummary = ({ answers }) => {
  const { t, updateFarmer } = useApp();
  const nav = useNavigate();
  const [f, setF] = useState({
    landValue: answers.land.value, landUnit: answers.land.unit, crops: answers.crops.raw, irrigation: answers.irrigation.raw,
    sowing: answers.sowing.raw, season: answers.sowing.season || "", budget: answers.budget, other: answers.other || "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const reparse = async (field, raw, orig) => {
    if (raw === orig.raw) return orig;
    const { data } = await api.post("/parse/field", { field, text: raw || "-" });
    return field === "crops" ? { crops: data.crops, raw } : { types: data.types, raw };
  };

  const save = async () => {
    const land = Number(f.landValue);
    const budget = Number(f.budget);
    if (!(land > 0)) return setError(t("issue_non_positive"));
    if (!(budget > 0)) return setError(t("issue_budget_non_positive"));
    setBusy(true);
    try {
      const crops = await reparse("crops", f.crops.trim(), answers.crops);
      const irrigation = await reparse("irrigation", f.irrigation.trim(), answers.irrigation);
      await updateFarmer({
        land: { value: land, unit: f.landUnit }, crops, irrigation, budget,
        sowing: { ...answers.sowing, raw: f.sowing.trim(), season: f.season || null },
        other_details: f.other.trim(), step: "crop",
      });
      nav("/crops");
    } catch {
      setError(t("somethingWrong"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="kb-card p-5 sm:p-7 kb-rise" data-testid="farm-summary-card">
      <h2 className="font-display text-2xl text-[var(--kb-forest)]">{t("summaryTitle")}</h2>
      <p className="text-base text-[#4A5850]">{t("summarySub")}</p>
      <div className="mt-5 grid gap-4">
        <Row label={t("sLand")}>
          <input type="number" min="0" step="any" value={f.landValue} onChange={set("landValue")} className={inputCls} data-testid="summary-land-input" />
          <select value={f.landUnit} onChange={set("landUnit")} className={`${inputCls} max-w-[160px]`} data-testid="summary-unit-select">
            <option value="acres">{t("acres")}</option>
            <option value="hectares">{t("hectares")}</option>
          </select>
        </Row>
        <Row label={t("sCrops")}><input value={f.crops} onChange={set("crops")} className={inputCls} data-testid="summary-crops-input" /></Row>
        <Row label={t("sIrrigation")}><input value={f.irrigation} onChange={set("irrigation")} className={inputCls} data-testid="summary-irrigation-input" /></Row>
        <Row label={t("sSowing")}>
          <input value={f.sowing} onChange={set("sowing")} className={inputCls} data-testid="summary-sowing-input" />
          <select value={f.season} onChange={set("season")} className={`${inputCls} max-w-[160px]`} data-testid="summary-season-select">
            <option value="">—</option>
            {["kharif", "rabi", "summer"].map((s) => <option key={s} value={s}>{t(`season_${s}`)}</option>)}
          </select>
        </Row>
        <Row label={`${t("sBudget")} (₹)`}>
          <input type="number" min="0" value={f.budget} onChange={set("budget")} className={inputCls} data-testid="summary-budget-input" />
        </Row>
        <Row label={t("sOther")}><input value={f.other} onChange={set("other")} className={inputCls} data-testid="summary-other-input" /></Row>
      </div>
      {error && <p className="mt-3 font-semibold text-[var(--kb-terracotta)]" data-testid="farm-summary-error">{error}</p>}
      <button onClick={save} disabled={busy} data-testid="farm-summary-save-button" className="kb-press mt-6 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--kb-forest)] text-[var(--kb-cream)] h-14 text-lg font-semibold">
        {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />} {t("saveFarm")}
      </button>
    </div>
  );
};
