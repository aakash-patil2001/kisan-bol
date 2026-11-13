import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, Droplets, MapPin, RefreshCw, Ruler, CalendarRange } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ListenButton } from "@/components/ListenButton";
import { DiaryCard } from "@/components/DiaryCard";
import { ProgressCard } from "@/components/ProgressCard";
import { useApp } from "@/context/AppContext";
import { api } from "@/lib/api";
import { pick } from "@/lib/i18n";

const LOCALE = { en: "en-IN", hi: "hi-IN", mr: "mr-IN" };

const Ctx = ({ icon: Icon, children, testid }) => (
  <span className="inline-flex items-center gap-1.5 text-sm text-[#4A5850]" data-testid={testid}>
    <Icon className="w-4 h-4 text-[var(--kb-sage)]" /> {children}
  </span>
);

const CropCard = () => {
  const { t, lang, farmer, content } = useApp();
  const nav = useNavigate();
  const crop = content.crops[farmer.selected_crop];
  const irr = farmer.irrigation?.types?.length ? farmer.irrigation.types.map((x) => t(`irr_${x}`)).join(", ") : farmer.irrigation?.raw;
  return (
    <div className="kb-card overflow-hidden flex" data-testid="selected-crop-banner">
      <img src={crop.image} alt={pick(crop.name, lang)} className="w-28 sm:w-36 object-cover shrink-0" />
      <div className="p-4 sm:p-5 flex-1 min-w-0">
        <p className="kb-eyebrow text-[var(--kb-sage)]">{t("myCrop")}</p>
        <p className="font-display text-3xl text-[var(--kb-forest)] leading-tight" data-testid="selected-crop-name">{pick(crop.name, lang)}</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {farmer.land && <Ctx icon={Ruler} testid="crop-context-land">{farmer.land.value} {t(farmer.land.unit)}</Ctx>}
          {irr && <Ctx icon={Droplets} testid="crop-context-irrigation">{irr}</Ctx>}
          {farmer.sowing?.raw && <Ctx icon={CalendarRange} testid="crop-context-sowing">{t("sowingLabel")}: {farmer.sowing.raw}</Ctx>}
        </div>
        <button onClick={() => nav("/crops")} data-testid="change-crop-button"
          className="kb-press mt-3 inline-flex items-center gap-2 rounded-full border-2 border-[var(--kb-forest)] px-4 h-11 font-semibold text-[var(--kb-forest)] hover:bg-[var(--kb-sand)]">
          <RefreshCw className="w-4 h-4" /> {t("changeCrop")}
        </button>
      </div>
    </div>
  );
};

const LearnTeaser = () => {
  const { t } = useApp();
  return (
    <Link to="/learn" data-testid="learn-teaser-link" className="group relative block overflow-hidden rounded-[18px] min-h-[180px] text-[var(--kb-cream)]">
      <img src="/images/fields.jpg" alt="" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
      <div className="absolute inset-0 bg-[#0F2419]/70" />
      <div className="relative p-6">
        <p className="kb-eyebrow text-[var(--kb-wheat)]">{t("navLearn")}</p>
        <p className="mt-2 text-lg leading-relaxed max-w-sm">{t("learnTeaserText")}</p>
        <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-[var(--kb-wheat)] text-[var(--kb-forest)] px-5 h-11 font-semibold">
          {t("open")} <ArrowUpRight className="w-4 h-4" />
        </span>
      </div>
    </Link>
  );
};

export default function Dashboard() {
  const { t, lang, farmer } = useApp();
  const [entries, setEntries] = useState([]);
  const [progress, setProgress] = useState(null);
  const base = `/farmers/${farmer.id}`;

  const loadDiary = useCallback(() => {
    api.get(`${base}/diary`).then((r) => setEntries(r.data));
    api.get(`${base}/progress`).then((r) => setProgress(r.data));
  }, [base]);

  useEffect(() => {
    loadDiary();
  }, [loadDiary, farmer.selected_crop]);

  const greeting = t("greeting", { name: farmer.name });
  const today = new Date().toLocaleDateString(LOCALE[lang], { weekday: "long", day: "numeric", month: "long" });
  return (
    <AppShell testid="dashboard-page">
      <section className="grid lg:grid-cols-[1.35fr_1fr] gap-5 lg:gap-8 items-end mt-2">
        <div className="kb-rise">
          <p className="kb-eyebrow text-[var(--kb-ochre)]" data-testid="dashboard-date">{today}</p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl text-[var(--kb-forest)] leading-[1.08]" data-testid="dashboard-greeting">{greeting}</h1>
          <p className="mt-3 inline-flex items-center gap-1.5 text-base text-[#4A5850]" data-testid="dashboard-location">
            <MapPin className="w-4 h-4 text-[var(--kb-terracotta)]" />
            {[farmer.village, farmer.taluka, farmer.district].filter(Boolean).join(", ")}
          </p>
          <div className="mt-3"><ListenButton text={greeting} testid="tts-listen-greeting" /></div>
        </div>
        <CropCard />
      </section>
      <section className="mt-8 grid lg:grid-cols-[1.35fr_1fr] gap-6 lg:gap-8 items-start">
        <DiaryCard entries={entries} onAdded={loadDiary} />
        <div className="grid gap-6">
          <ProgressCard progress={progress} />
          <LearnTeaser />
        </div>
      </section>
    </AppShell>
  );
}
