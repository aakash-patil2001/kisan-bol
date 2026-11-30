import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Cloud, CloudRain, CloudSun, Info, Sun, ChevronDown } from "lucide-react";
import { ListenButton } from "@/components/ListenButton";
import { DemoBadge } from "@/components/Loader";
import { useApp } from "@/context/AppContext";
import { pick } from "@/lib/i18n";
import { alertText } from "@/lib/weather";

const LOCALE = { en: "en-IN", hi: "hi-IN", mr: "mr-IN" };
const ICONS = { sunny: Sun, partly_cloudy: CloudSun, cloudy: Cloud, rain: CloudRain };

const useStageName = () => {
  const { lang, content } = useApp();
  return (id) => pick(content.lifecycle.find((s) => s.id === id)?.name, lang) || id;
};

const scrollToCard = () => document.getElementById("weather-card")?.scrollIntoView({ behavior: "smooth", block: "start" });

/** Always-visible alert banner on the home screen + a floating rain button once scrolled past. */
export const WeatherAlertBanner = ({ weather, error }) => {
  const { t } = useApp();
  const stageName = useStageName();
  const ref = useRef(null);
  const [offscreen, setOffscreen] = useState(false);

  useEffect(() => {
    if (!ref.current) return undefined;
    const io = new IntersectionObserver(([e]) => setOffscreen(!e.isIntersecting), { threshold: 0 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [weather]);

  if (error) {
    return (
      <div className="mt-2 rounded-[18px] border border-[#E0D7C6] bg-white px-4 py-3 text-base text-[#4A5850]" data-testid="weather-alert-unavailable">
        {t("wxUnavailable")}
      </div>
    );
  }
  if (!weather) return <div className="mt-2 h-24 rounded-[18px] bg-[var(--kb-sand)] animate-pulse" data-testid="weather-alert-loading" />;

  const { alert, forecast } = weather;
  const level = alert.level;
  const txt = alertText(t, alert, stageName(alert.stage));
  const strong = level === "strong";
  const Icon = strong ? AlertTriangle : level === "general" ? CloudRain : Sun;
  const tone = strong
    ? "bg-[var(--kb-terracotta)] text-white border-[#9E3F1E] shadow-[0_18px_40px_-20px_rgba(200,90,50,0.9)]"
    : level === "general"
      ? "bg-[#FBEFD9] text-[#5C3209] border-[var(--kb-ochre)]/60"
      : "bg-white text-[var(--kb-forest)] border-[#E0D7C6]";

  return (
    <>
      <section ref={ref} role="alert" data-testid="weather-alert-banner" data-level={level}
        className={`mt-2 rounded-[20px] border-2 p-4 sm:p-5 kb-rise ${tone}`}>
        <div className="flex items-start gap-3">
          <span className={`relative grid place-items-center w-12 h-12 shrink-0 rounded-full ${strong ? "bg-white/20" : level === "general" ? "bg-[var(--kb-ochre)]/20" : "bg-[var(--kb-sand)]"}`}>
            {strong && <span className="absolute inset-0 rounded-full bg-white/30 animate-ping" aria-hidden="true" />}
            <Icon className="w-6 h-6 relative" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className={`text-sm font-bold uppercase tracking-wide ${strong ? "text-white/90" : "opacity-80"}`}>{t("wxAlertTitle")}</p>
              {forecast.is_demo && (
                <DemoBadge testid="weather-alert-demo-badge"><Info className="w-3.5 h-3.5" /> {t("wxDemo")}</DemoBadge>
              )}
            </div>
            <p className={`mt-1 leading-snug ${strong ? "font-display text-2xl sm:text-3xl" : "text-lg sm:text-xl font-semibold"}`} data-testid="weather-alert-headline">
              {txt.headline}
            </p>
            {txt.body && <p className="mt-2 text-base sm:text-lg leading-relaxed" data-testid="weather-alert-body">{txt.body}</p>}
            {txt.extra && <p className="mt-1 text-base leading-relaxed text-white/90" data-testid="weather-alert-general">{txt.extra}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <ListenButton text={txt.speak} dark={strong} testid="tts-listen-weather-alert" />
              <button type="button" onClick={scrollToCard} data-testid="weather-alert-details-button"
                className={`kb-press inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold min-h-[38px] ${strong ? "bg-white/10 border-white/30 hover:bg-white/20" : "bg-white border-[#E0D7C6] text-[var(--kb-forest)] hover:bg-[var(--kb-sand)]"}`}>
                {t("wxSeeDetails")} <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
      {offscreen && level !== "none" && (
        <button type="button" data-testid="weather-alert-fab" aria-label={t("wxAlertTitle")}
          onClick={() => ref.current?.scrollIntoView({ behavior: "smooth", block: "center" })}
          className={`kb-press fixed right-4 bottom-24 lg:bottom-8 z-40 grid place-items-center w-14 h-14 rounded-full border-2 shadow-lg ${strong ? "bg-[var(--kb-terracotta)] border-white text-white" : "bg-[var(--kb-wheat)] border-white text-[var(--kb-forest)]"}`}>
          {strong && <span className="absolute inset-0 rounded-full bg-[var(--kb-terracotta)]/40 animate-ping" aria-hidden="true" />}
          <Icon className="w-6 h-6 relative" />
        </button>
      )}
    </>
  );
};

/** Weather details card (next 5 days). */
export const WeatherCard = ({ weather }) => {
  const { t, lang } = useApp();
  if (!weather) return null;
  const { forecast } = weather;
  const loc = forecast.location || {};
  const place = [loc.village, loc.taluka].filter(Boolean).join(", ") || loc.district;
  const today = new Date().toISOString().slice(0, 10);
  const dayLabel = (d) =>
    d === today ? t("wxToday") : new Date(`${d}T00:00:00`).toLocaleDateString(LOCALE[lang], { weekday: "short", day: "numeric" });

  return (
    <section id="weather-card" className="kb-card p-6 sm:p-7 scroll-mt-4" data-testid="weather-card">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="font-display text-2xl text-[var(--kb-forest)]">{t("wxCardTitle")}</h2>
        {forecast.is_demo && <DemoBadge testid="weather-card-demo-badge"><Info className="w-3.5 h-3.5" /> {t("wxDemo")}</DemoBadge>}
      </div>
      {place && <p className="mt-1 text-sm text-[#708277]" data-testid="weather-card-location">{t("wxFor", { place })}</p>}
      <p className="mt-4 text-sm font-semibold text-[#708277]">{t("wxNext5")}</p>
      <ol className="mt-2 grid grid-cols-5 gap-1.5" data-testid="weather-days">
        {forecast.days.map((d) => {
          const Icon = ICONS[d.condition] || Cloud;
          return (
            <li key={d.date} data-testid={`weather-day-${d.date}`}
              className={`flex flex-col items-center text-center rounded-2xl px-1 py-3 ${d.rain_expected ? "bg-[#E4EEF5] text-[#1F4A66]" : "bg-[var(--kb-sand)] text-[var(--kb-forest)]"}`}>
              <span className="text-xs font-semibold leading-tight">{dayLabel(d.date)}</span>
              <Icon className="my-2 w-7 h-7" aria-hidden="true" />
              <span className="text-[11px] sm:text-xs leading-tight font-semibold">{t(`wx_${d.condition}`)}</span>
              {d.temp_max_c != null && (
                <span className="mt-1 text-xs text-[#4A5850]">{Math.round(d.temp_max_c)}° / {Math.round(d.temp_min_c)}°</span>
              )}
            </li>
          );
        })}
      </ol>
      {forecast.is_demo && (
        <p className="mt-4 text-sm text-[#6B3A0F] bg-[#FBEFD9] rounded-2xl px-4 py-3 leading-relaxed" data-testid="weather-demo-note">{t("wxDemoNote")}</p>
      )}
    </section>
  );
};
