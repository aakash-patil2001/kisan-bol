import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, Camera, Droplets, MapPin, RefreshCw, Ruler, CalendarRange, History, PlusCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ListenButton } from "@/components/ListenButton";
import { DiaryCard } from "@/components/DiaryCard";
import { ProgressCard } from "@/components/ProgressCard";
import { WeatherAlertBanner, WeatherCard } from "@/components/Weather";
import { getForecast } from "@/lib/weather";
import { useApp } from "@/context/AppContext";
import { api } from "@/lib/api";
import { pick, inr } from "@/lib/i18n";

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

const LastSeasonCard = () => {
  const { t, lang, farmer, content } = useApp();
  const [sum, setSum] = useState(undefined); // undefined=loading, null=none, obj=record
  useEffect(() => {
    api.get(`/farmers/${farmer.id}/last-season`).then((r) => setSum(r.data.record ? r.data : null)).catch(() => setSum(null));
  }, []);
  if (sum === undefined) return null;
  const cropLabel = (c) => (content.crops[c] ? pick(content.crops[c].name, lang) : c);
  return (
    <div className="kb-card p-5 sm:p-6" data-testid="dashboard-last-season-card">
      <p className="inline-flex items-center gap-2 kb-eyebrow text-[var(--kb-ochre)]"><History className="w-4 h-4" /> {t("lsNavTitle")}</p>
      {sum ? (
        <>
          <p className="mt-2 font-display text-2xl text-[var(--kb-forest)]" data-testid="dashboard-ls-crops">
            {sum.record.crops.map(cropLabel).join(", ") || sum.record.crops_raw || "—"}
          </p>
          {sum.msp.filter((m) => m.sold_price).map((m) => (
            <p key={m.crop} className="mt-1 text-sm">
              {m.has_msp ? (
                <span className="text-[#4A5850]">{cropLabel(m.crop)}: {t("lsYouSold", { price: inr(m.sold_price) })}, {t("lsMspWas", { msp: inr(m.msp), season: m.marketing_season })}</span>
              ) : (
                <span className="text-[#8A4B12]">{cropLabel(m.crop)}: {t("lsMspNA")}</span>
              )}
            </p>
          ))}
          <Link to="/last-season" data-testid="dashboard-ls-edit" className="kb-press mt-4 inline-flex items-center gap-2 rounded-full border-2 border-[var(--kb-forest)] px-4 h-11 font-semibold text-[var(--kb-forest)] hover:bg-[var(--kb-sand)]">
            <RefreshCw className="w-4 h-4" /> {t("lsCardEdit")}
          </Link>
        </>
      ) : (
        <>
          <p className="mt-2 font-display text-2xl text-[var(--kb-forest)]">{t("lsCardTitle")}</p>
          <p className="mt-1 text-base text-[#4A5850]">{t("lsCardSub")}</p>
          <Link to="/last-season" data-testid="dashboard-ls-add" className="kb-press mt-4 inline-flex items-center gap-2 rounded-full bg-[var(--kb-forest)] text-[var(--kb-cream)] px-5 h-12 font-semibold">
            <PlusCircle className="w-5 h-5" /> {t("lsCardCta")}
          </Link>
        </>
      )}
    </div>
  );
};

const CheckCropCta = () => {
  const { t } = useApp();
  return (
    <Link to="/check" data-testid="home-check-crop-button"
      className="kb-press group flex items-center gap-4 rounded-[22px] bg-[var(--kb-forest)] text-[var(--kb-cream)] p-4 sm:p-5 shadow-[0_24px_50px_-28px_rgba(27,59,43,0.7)]">
      <span className="grid place-items-center w-14 h-14 shrink-0 rounded-full bg-[var(--kb-wheat)] text-[var(--kb-forest)]">
        <Camera className="w-7 h-7" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block font-display text-2xl leading-tight">{t("dgCta")}</span>
        <span className="block mt-0.5 text-base text-[var(--kb-cream)]/80">{t("dgCtaSub")}</span>
      </span>
      <ArrowUpRight className="w-6 h-6 text-[var(--kb-wheat)] group-hover:translate-x-0.5 transition-transform" />
    </Link>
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
  const [weather, setWeather] = useState(null);
  const [weatherError, setWeatherError] = useState(false);
  const base = `/farmers/${farmer.id}`;

  const loadDiary = useCallback(() => {
    api.get(`${base}/diary`).then((r) => setEntries(r.data));
    api.get(`${base}/progress`).then((r) => setProgress(r.data));
    // alert depends on the current diary stage, so refresh it with the diary
    getForecast(farmer.id)
      .then((w) => { setWeather(w); setWeatherError(false); })
      .catch(() => setWeatherError(true));
  }, [base, farmer.id]);

  useEffect(() => {
    loadDiary();
  }, [loadDiary, farmer.selected_crop]);

  const greeting = t("greeting", { name: farmer.name });
  const today = new Date().toLocaleDateString(LOCALE[lang], { weekday: "long", day: "numeric", month: "long" });
  return (
    <AppShell testid="dashboard-page">
      <WeatherAlertBanner weather={weather} error={weatherError} />
      <section className="mt-6 grid lg:grid-cols-[1.35fr_1fr] gap-5 lg:gap-8 items-end">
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
      <div className="mt-6"><CheckCropCta /></div>
      <section className="mt-8 grid lg:grid-cols-[1.35fr_1fr] gap-6 lg:gap-8 items-start">
        <DiaryCard entries={entries} onAdded={loadDiary} />
        <div className="grid gap-6">
          <WeatherCard weather={weather} />
          <ProgressCard progress={progress} />
          <LastSeasonCard />
          <LearnTeaser />
        </div>
      </section>
    </AppShell>
  );
}
