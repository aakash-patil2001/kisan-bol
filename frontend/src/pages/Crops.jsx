import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Droplets, Info, Loader2 } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { DemoBadge, Loader } from "@/components/Loader";
import { ListenButton } from "@/components/ListenButton";
import { useApp } from "@/context/AppContext";
import { api } from "@/lib/api";
import { pick } from "@/lib/i18n";

const FIT_STYLE = {
  good: "bg-[#E3EFE6] text-[var(--kb-forest)]",
  possible: "bg-[#FBEFD9] text-[#8A4B12]",
  careful: "bg-[#F6E1D8] text-[#8C3A1C]",
};

const CropCard = ({ item, crop, current, onChoose, busy, i }) => {
  const { t, lang } = useApp();
  const name = pick(crop.name, lang);
  return (
    <article className="kb-card overflow-hidden flex flex-col kb-rise" style={{ animationDelay: `${i * 70}ms` }} data-testid={`crop-card-${item.id}`}>
      <div className="relative h-44 sm:h-52">
        <img src={crop.image} alt={name} className="w-full h-full object-cover" />
        <span className={`absolute top-3 left-3 rounded-full px-3 py-1 text-sm font-bold ${FIT_STYLE[item.fit]}`} data-testid={`crop-fit-${item.id}`}>
          {t(`fit_${item.fit}`)}
        </span>
        {current && (
          <span className="absolute top-3 right-3 rounded-full bg-[var(--kb-forest)] text-[var(--kb-cream)] px-3 py-1 text-sm font-semibold">{t("currentCrop")}</span>
        )}
      </div>
      <div className="p-5 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-3xl text-[var(--kb-forest)]">{name}</h3>
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--kb-sage)]">
            <Droplets className="w-4 h-4" /> {t(`water_${crop.water}`)}
          </span>
        </div>
        <p className="mt-2 text-base leading-relaxed text-[#1A241E]">{pick(crop.desc, lang)}</p>
        <ul className="mt-3 space-y-1.5">
          {[...item.reasons.map((r) => t(`r_${r}`)), ...pick(crop.considerations, lang)].map((r) => (
            <li key={r} className="flex gap-2 text-base text-[#4A5850]"><Check className="w-4 h-4 mt-1 shrink-0 text-[var(--kb-leaf)]" />{r}</li>
          ))}
        </ul>
        <div className="mt-4"><ListenButton text={`${name}. ${pick(crop.desc, lang)}`} testid={`tts-listen-crop-${item.id}`} /></div>
        <button
          onClick={() => onChoose(item.id)}
          disabled={busy}
          data-testid={`crop-select-${item.id}-button`}
          className="kb-press mt-5 w-full rounded-full bg-[var(--kb-forest)] hover:bg-[var(--kb-leaf)] text-[var(--kb-cream)] h-14 text-lg font-semibold inline-flex items-center justify-center gap-2"
        >
          {busy === item.id && <Loader2 className="w-5 h-5 animate-spin" />}
          {t("chooseCrop", { crop: name })}
        </button>
      </div>
    </article>
  );
};

export default function Crops() {
  const { t, farmer, content, updateFarmer } = useApp();
  const nav = useNavigate();
  const [items, setItems] = useState(null);
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    api.get(`/farmers/${farmer.id}/recommendations`).then((r) => setItems(r.data.items));
  }, [farmer.id]);

  const choose = async (id) => {
    setBusy(id);
    await updateFarmer({ selected_crop: id, step: "dashboard" });
    nav("/dashboard");
  };

  if (!items) return <Loader />;
  return (
    <main className="min-h-screen bg-[var(--kb-cream)]" data-testid="crops-page">
      <div className="mx-auto max-w-6xl px-5 pb-12">
        <TopBar back={farmer.step === "dashboard" ? "/dashboard" : undefined} />
        <div className="max-w-2xl">
          <DemoBadge testid="crops-demo-badge"><Info className="w-4 h-4" /> {t("demo")}</DemoBadge>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl text-[var(--kb-forest)] leading-tight">{t("cropsTitle")}</h1>
          <p className="mt-2 text-lg text-[#4A5850]">{t("cropsSub")}</p>
          <p className="mt-4 rounded-2xl bg-[#FBEFD9] px-4 py-3 text-base text-[#6B3A0F]" data-testid="crops-demo-note">{t("cropsDemoNote")}</p>
        </div>
        <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((it, i) => (
            <CropCard key={it.id} i={i} item={it} crop={content.crops[it.id]} current={farmer.selected_crop === it.id} onChoose={choose} busy={busy} />
          ))}
        </div>
      </div>
    </main>
  );
}
