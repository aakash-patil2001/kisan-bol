import { api } from "@/lib/api";

/**
 * Weather service (frontend side). The backend decides the provider (demo now, IMD later),
 * so swapping the source needs no UI change.
 * Response: { forecast: { is_demo, source, location, days: [{ date, condition, rain_expected, temp_max_c, temp_min_c }] },
 *             alert: { level: "none"|"general"|"strong", rain_in_days, rain_date, stage, stage_kind } }
 */
export const getForecast = (farmerId) => api.get(`/farmers/${farmerId}/weather`).then((r) => r.data);

export const whenText = (t, n) => (n === 0 ? t("wxWhenToday") : n === 1 ? t("wxWhenTomorrow") : t("wxWhenDays", { n }));

/** Builds the farmer-facing alert text in the current language. */
export const alertText = (t, alert, stageName) => {
  if (!alert || alert.level === "none") return { headline: t("wxNoRain"), body: "", speak: t("wxNoRain") };
  const when = whenText(t, alert.rain_in_days);
  const general = t("wxRainGeneral", { when });
  if (alert.level === "strong") {
    const headline = t(alert.stage_kind === "spraying" ? "wxStrongSpray" : "wxStrongFert");
    const why = t("wxStrongWhy", { stage: stageName, when });
    return { headline, body: why, extra: general, speak: `${headline} ${why} ${general}` };
  }
  return { headline: general, body: "", speak: general };
};
