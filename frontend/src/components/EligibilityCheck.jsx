import { useEffect, useState } from "react";
import { ChevronDown, ClipboardCheck, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { SchemeResultCard } from "@/components/SchemeResultCard";
import { useApp } from "@/context/AppContext";
import { api } from "@/lib/api";

const IRR = ["drip", "sprinkler", "borewell", "well", "canal", "farm_pond", "river", "rainfed"];
const CATS = ["general", "obc", "sc", "st", "prefer_not"];
const acresOf = (land) => (land ? (land.unit === "acres" ? land.value : land.value * 2.471) : "");

const TriChoice = ({ label, value, onChange, id }) => {
  const { t } = useApp();
  const opts = [["true", "eligYes"], ["false", "eligNo"], ["null", "eligDontKnow"]];
  return (
    <div data-testid={`elig-q-${id}`}>
      <p className="font-semibold text-[var(--kb-forest)]">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {opts.map(([v, k]) => (
          <button key={v} data-testid={`elig-${id}-${v}`} onClick={() => onChange(v === "null" ? null : v === "true")}
            className={`kb-press rounded-full border-2 px-5 h-12 font-semibold ${String(value) === v ? "border-[var(--kb-leaf)] bg-white" : "border-[#E0D7C6] bg-white/60"}`}>
            {t(k)}
          </button>
        ))}
      </div>
    </div>
  );
};

const Group = ({ titleKey, items, tone, openByDefault }) => {
  const { t } = useApp();
  const [open, setOpen] = useState(openByDefault);
  const color = tone === "not_eligible" ? "text-[#8C3A1C]" : tone === "maybe" ? "text-[#8A4B12]" : "text-[var(--kb-forest)]";
  return (
    <section data-testid={`elig-group-${tone}`}>
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between gap-2" data-testid={`elig-group-toggle-${tone}`}>
        <h3 className={`font-display text-2xl ${color}`}>{t(titleKey)} <span className="text-base">({items.length})</span></h3>
        <ChevronDown className={`w-6 h-6 ${color} transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="mt-4 grid gap-4">
          {items.length === 0 ? <p className="text-base text-[#708277]">{t("eligNone")}</p>
            : items.map((it) => <SchemeResultCard key={it.scheme.id} scheme={it.scheme} reasons={it.reasons} tone={tone} defaultOpen={tone === "eligible"} />)}
        </div>
      )}
    </section>
  );
};

export const EligibilityCheck = () => {
  const { t, farmer } = useApp();
  const [phase, setPhase] = useState("loading"); // loading | intro | form | results
  const [groups, setGroups] = useState(null);
  const [busy, setBusy] = useState(false);
  const [p, setP] = useState(() => ({
    land_tenure: "own",
    land_acres: acresOf(farmer.land),
    state: farmer.state || "Maharashtra",
    district: farmer.district || "",
    land_record_in_name: null, aadhaar_bank_linked: null, has_kcc: null, crop_insured: null, family_excluded: null,
    irrigation_source: farmer.irrigation?.types?.[0] || "",
    social_category: "",
  }));

  useEffect(() => {
    api.get(`/farmers/${farmer.id}/eligibility`).then((r) => {
      if (r.data.profile) { setGroups(r.data.groups); setP((x) => ({ ...x, ...r.data.profile })); setPhase("results"); }
      else setPhase("intro");
    }).catch(() => setPhase("intro"));
  }, [farmer.id]);

  const set = (k) => (v) => setP((x) => ({ ...x, [k]: v }));
  const run = async () => {
    setBusy(true);
    try {
      const body = { ...p, land_acres: p.land_acres === "" ? null : Number(p.land_acres), social_category: p.social_category || null, irrigation_source: p.irrigation_source || null };
      const { data } = await api.post(`/farmers/${farmer.id}/eligibility`, body);
      setGroups(data.groups);
      setPhase("results");
    } catch { toast.error(t("somethingWrong")); }
    finally { setBusy(false); }
  };

  if (phase === "loading") return null;

  if (phase === "results" && groups) {
    return (
      <div className="grid gap-8" data-testid="elig-results">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <p className="flex items-center gap-2 rounded-2xl bg-[#E3EFE6] px-4 py-3 text-sm font-semibold text-[var(--kb-forest)]">
            <ShieldCheck className="w-4 h-4" /> {t("eligGovDecides")}
          </p>
          <button onClick={() => setPhase("form")} data-testid="elig-retake" className="kb-press rounded-full border-2 border-[var(--kb-forest)] px-4 h-11 font-semibold text-[var(--kb-forest)]">{t("eligRetake")}</button>
        </div>
        <Group titleKey="eligGroupEligible" items={groups.eligible} tone="eligible" openByDefault />
        <Group titleKey="eligGroupMaybe" items={groups.maybe} tone="maybe" openByDefault />
        <Group titleKey="eligGroupNo" items={groups.not_eligible} tone="not_eligible" openByDefault={false} />
      </div>
    );
  }

  if (phase === "intro") {
    return (
      <div className="kb-card p-6 sm:p-7" data-testid="elig-intro">
        <p className="flex items-center gap-2 kb-eyebrow text-[var(--kb-ochre)]"><ClipboardCheck className="w-4 h-4" /> {t("tabSchemes")}</p>
        <h2 className="mt-2 font-display text-3xl text-[var(--kb-forest)]">{t("eligTitle")}</h2>
        <p className="mt-2 text-base text-[#4A5850]">{t("eligSub")}</p>
        <button onClick={() => setPhase("form")} data-testid="elig-start" className="kb-press mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--kb-forest)] text-[var(--kb-cream)] px-6 h-14 text-lg font-semibold">
          {t("eligStart")}
        </button>
      </div>
    );
  }

  // form
  const inputCls = "w-full rounded-2xl border-2 border-[#E0D7C6] bg-[var(--kb-cream)] px-4 h-12 text-lg outline-none focus:border-[var(--kb-ochre)]";
  return (
    <div className="kb-card p-6 sm:p-7 grid gap-6" data-testid="elig-form">
      <h2 className="font-display text-3xl text-[var(--kb-forest)]">{t("eligTitle")}</h2>

      <div data-testid="elig-q-tenure">
        <p className="font-semibold text-[var(--kb-forest)]">{t("qTenure")}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {["own", "lease", "sharecrop"].map((v) => (
            <button key={v} data-testid={`elig-tenure-${v}`} onClick={() => set("land_tenure")(v)}
              className={`kb-press rounded-full border-2 px-5 h-12 font-semibold ${p.land_tenure === v ? "border-[var(--kb-leaf)] bg-white" : "border-[#E0D7C6] bg-white/60"}`}>{t(`tenure_${v}`)}</button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block"><span className="text-sm font-semibold text-[#4A5850]">{t("qLandAcres")} <span className="text-[#708277]">· {t("eligPrefilled")}</span></span>
          <input type="number" min="0" step="any" value={p.land_acres} onChange={(e) => set("land_acres")(e.target.value)} data-testid="elig-land-acres" className={`mt-1 ${inputCls}`} /></label>
        <label className="block"><span className="text-sm font-semibold text-[#4A5850]">{t("qDistrict")} <span className="text-[#708277]">· {t("eligPrefilled")}</span></span>
          <input value={p.district} onChange={(e) => set("district")(e.target.value)} data-testid="elig-district" className={`mt-1 ${inputCls}`} /></label>
      </div>

      <TriChoice id="land_name" label={t("qLandName")} value={p.land_record_in_name} onChange={set("land_record_in_name")} />
      <TriChoice id="aadhaar" label={t("qAadhaarBank")} value={p.aadhaar_bank_linked} onChange={set("aadhaar_bank_linked")} />
      <TriChoice id="kcc" label={t("qKcc")} value={p.has_kcc} onChange={set("has_kcc")} />
      <TriChoice id="insured" label={t("qInsured")} value={p.crop_insured} onChange={set("crop_insured")} />
      <TriChoice id="family" label={t("qFamilyExcluded")} value={p.family_excluded} onChange={set("family_excluded")} />

      <label className="block"><span className="text-sm font-semibold text-[#4A5850]">{t("qIrrigation")}</span>
        <select value={p.irrigation_source} onChange={(e) => set("irrigation_source")(e.target.value)} data-testid="elig-irrigation" className={`mt-1 ${inputCls}`}>
          <option value="">—</option>
          {IRR.map((i) => <option key={i} value={i}>{t(`irr_${i}`)}</option>)}
        </select></label>

      <div data-testid="elig-q-social">
        <p className="font-semibold text-[var(--kb-forest)]">{t("qSocial")}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {CATS.map((v) => (
            <button key={v} data-testid={`elig-social-${v}`} onClick={() => set("social_category")(p.social_category === v ? "" : v)}
              className={`kb-press rounded-full border-2 px-4 h-11 font-semibold ${p.social_category === v ? "border-[var(--kb-leaf)] bg-white" : "border-[#E0D7C6] bg-white/60"}`}>{t(`cat_${v}`)}</button>
          ))}
        </div>
      </div>

      <button onClick={run} disabled={busy} data-testid="elig-run" className="kb-press w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--kb-forest)] text-[var(--kb-cream)] h-14 text-lg font-semibold">
        {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <ClipboardCheck className="w-5 h-5" />} {t("eligRun")}
      </button>
      <p className="text-sm text-[#708277]">{t("eligGovDecides")}</p>
    </div>
  );
};
