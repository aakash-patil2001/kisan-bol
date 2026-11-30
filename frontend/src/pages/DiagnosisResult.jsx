import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { AlertTriangle, Ban, BookmarkCheck, BookmarkPlus, CloudRain, ExternalLink, HelpCircle, Info, ListChecks, Phone, Search, ShieldAlert, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { ListenButton } from "@/components/ListenButton";
import { DemoBadge, Loader } from "@/components/Loader";
import { BackToFarm } from "@/pages/CheckCrop";
import { useApp } from "@/context/AppContext";
import { pick } from "@/lib/i18n";
import { getDiagnosis, saveDiagnosisToDiary } from "@/lib/diagnosis";
import { getForecast, whenText } from "@/lib/weather";

const LOCALE = { en: "en-IN", hi: "hi-IN", mr: "mr-IN" };
const CONF_TONE = { low: "bg-[#F3E3DC] text-[#8A3A1C]", medium: "bg-[#FBEFD9] text-[#8A4B12]", high: "bg-[#E3EFE6] text-[var(--kb-forest)]" };

const Card = ({ icon: Icon, title, tone = "text-[var(--kb-sage)]", children, testid }) => (
  <section className="kb-card p-5 sm:p-6" data-testid={testid}>
    <h2 className="flex items-center gap-2 font-display text-2xl text-[var(--kb-forest)]">
      <Icon className={`w-6 h-6 ${tone}`} /> {title}
    </h2>
    <div className="mt-3">{children}</div>
  </section>
);

const ContactRow = ({ c }) => {
  const { t, lang } = useApp();
  return (
    <li className="rounded-[18px] border border-[#E0D7C6] bg-[var(--kb-cream)] p-4" data-testid={`diagnosis-contact-${c.id}`}>
      <p className="text-lg font-semibold text-[var(--kb-forest)]">{pick(c.name, lang)}</p>
      <p className="mt-1 text-base leading-relaxed text-[#4A5850]">{pick(c.role, lang)}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {c.phone_verified ? (
          <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} data-testid={`diagnosis-contact-call-${c.id}`}
            className="kb-press inline-flex items-center gap-2 rounded-full bg-[var(--kb-forest)] text-[var(--kb-cream)] px-5 h-12 font-semibold">
            <Phone className="w-4 h-4" /> {t("schCall")} {c.phone}
          </a>
        ) : (
          <span className="inline-flex items-center gap-2 rounded-full bg-[#FBEFD9] text-[#8A4B12] px-4 h-12 text-sm font-semibold" data-testid={`diagnosis-contact-unverified-${c.id}`}>
            <Phone className="w-4 h-4" /> {t("schHelplineTodo")}
          </span>
        )}
        {c.url && (
          <a href={c.url} target="_blank" rel="noopener noreferrer" data-testid={`diagnosis-contact-open-${c.id}`}
            className="kb-press inline-flex items-center gap-2 rounded-full border-2 border-[var(--kb-forest)] bg-white px-4 h-12 font-semibold text-[var(--kb-forest)]">
            {c.url_label === "directory" ? <Search className="w-4 h-4" /> : <ExternalLink className="w-4 h-4" />}
            {t(c.url_label === "directory" ? "dgDirectory" : "dgWebsite")}
          </a>
        )}
      </div>
    </li>
  );
};

export default function DiagnosisResult() {
  const { id } = useParams();
  const { state } = useLocation();
  const { t, lang, farmer } = useApp();
  const [d, setD] = useState(state?.diagnosis?.id === id ? state.diagnosis : null);
  const [missing, setMissing] = useState(false);
  const [rain, setRain] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!d || d.id !== id) getDiagnosis(farmer.id, id).then(setD).catch(() => setMissing(true));
    getForecast(farmer.id).then((w) => setRain(w.alert.level !== "none" ? w : null)).catch(() => {});
  }, [id, farmer.id]);

  if (missing) {
    return (
      <AppShell testid="diagnosis-result-page">
        <BackToFarm />
        <p className="mt-6 text-lg" data-testid="diagnosis-not-found">{t("dgNotFound")}</p>
      </AppShell>
    );
  }
  if (!d) return <Loader />;

  const r = d.result;
  const ok = r.status === "ok";
  const p = (x) => pick(x, lang);
  const rainLine = rain ? t("dgRainNow", { when: whenText(t, rain.alert.rain_in_days) }) : null;
  const speak = ok
    ? [`${t("dgIssue")}: ${p(r.issue)}. ${t("dgConfidence")}: ${t(`conf_${r.confidence}`)}.`,
       `${t("dgWhy")}. ${r.why.map(p).join(" ")}`,
       `${t("dgDo")}. ${r.do_now.map((s, i) => `${i + 1}. ${p(s)}`).join(" ")}`,
       `${t("dgAvoid")}. ${r.avoid.map(p).join(" ")}`,
       t("dgDisclaimer")].join(" ")
    : `${t("dgUnsure")} ${t("dgDisclaimer")}`;

  const save = async () => {
    setSaving(true);
    try {
      const res = await saveDiagnosisToDiary(farmer.id, d.id);
      setD({ ...d, diary_entry_id: res.entry.id });
      toast.success(t("dgSavedDiary"));
    } catch {
      toast.error(t("somethingWrong"));
    } finally {
      setSaving(false);
    }
  };
  const saved = Boolean(d.diary_entry_id);

  return (
    <AppShell testid="diagnosis-result-page">
      <BackToFarm />
      <div className="mt-5 max-w-2xl grid gap-5">
        <div className="kb-card overflow-hidden">
          <img src={d.image} alt="" className="w-full max-h-[340px] object-contain bg-[#0F2419]" data-testid="diagnosis-result-photo" />
          <div className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              {r.is_demo && <DemoBadge testid="diagnosis-demo-badge"><Info className="w-3.5 h-3.5" /> {t("dgDemo")}</DemoBadge>}
              <span className="text-sm text-[#708277]">
                {new Date(d.created_at).toLocaleDateString(LOCALE[lang], { day: "numeric", month: "long", year: "numeric" })} · {t(`cat_${d.category}`)}
              </span>
            </div>
            {r.is_demo && <p className="mt-2 text-sm text-[#8A4B12]" data-testid="diagnosis-demo-note">{t("dgDemoNote")}</p>}
            {d.question && (
              <p className="mt-3 text-base text-[#1A241E]" data-testid="diagnosis-question">
                <span className="font-semibold text-[#708277]">{t("dgYouAsked")}:</span> “{d.question}”
              </p>
            )}
            <p className="mt-4 flex gap-2 rounded-2xl bg-[#F3E3DC] px-4 py-3 text-base leading-relaxed text-[#6E2E14]" data-testid="diagnosis-disclaimer">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" /> {t("dgDisclaimer")}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <ListenButton text={speak} testid="tts-listen-diagnosis" />
              <button type="button" onClick={save} disabled={saved || saving} data-testid="diagnosis-save-diary-button"
                className={`kb-press inline-flex items-center gap-2 rounded-full px-5 h-12 font-semibold ${saved ? "bg-[#E3EFE6] text-[var(--kb-forest)]" : "bg-[var(--kb-forest)] text-[var(--kb-cream)]"}`}>
                {saved ? <BookmarkCheck className="w-5 h-5" /> : <BookmarkPlus className="w-5 h-5" />}
                {t(saved ? "dgSavedDiary" : "dgSaveDiary")}
              </button>
            </div>
          </div>
        </div>

        {ok ? (
          <>
            <Card icon={Stethoscope} title={t("dgIssue")} testid="diagnosis-card-issue">
              <p className="font-display text-2xl sm:text-3xl text-[var(--kb-forest)] leading-snug" data-testid="diagnosis-issue">{p(r.issue)}</p>
              <p className="mt-3 inline-flex items-center gap-2">
                <span className="text-sm font-semibold text-[#708277]">{t("dgConfidence")}:</span>
                <span className={`rounded-full px-3 py-1 text-sm font-bold ${CONF_TONE[r.confidence]}`} data-testid="diagnosis-confidence">{t(`conf_${r.confidence}`)}</span>
              </p>
            </Card>
            <Card icon={HelpCircle} title={t("dgWhy")} testid="diagnosis-card-why">
              <ul className="grid gap-2">
                {r.why.map((w, i) => <li key={i} className="flex gap-3 text-lg leading-relaxed"><span className="mt-2.5 w-2 h-2 rounded-full bg-[var(--kb-ochre)] shrink-0" />{p(w)}</li>)}
              </ul>
            </Card>
            <Card icon={ListChecks} title={t("dgDo")} tone="text-[var(--kb-leaf)]" testid="diagnosis-card-do">
              <ol className="grid gap-3">
                {r.do_now.map((s, i) => (
                  <li key={i} className="flex gap-3" data-testid={`diagnosis-step-${i + 1}`}>
                    <span className="grid place-items-center w-8 h-8 shrink-0 rounded-full bg-[var(--kb-forest)] text-[var(--kb-cream)] font-bold">{i + 1}</span>
                    <div className="flex-1">
                      <p className="text-lg leading-relaxed">{p(s)}</p>
                      {s.weather_link && rainLine && (
                        <p className="mt-2 flex flex-wrap items-center gap-2 rounded-2xl bg-[#E4EEF5] px-3 py-2 text-base font-semibold text-[#1F4A66]" data-testid="diagnosis-rain-warning">
                          <CloudRain className="w-5 h-5" /> {rainLine}
                          {rain.forecast.is_demo && <DemoBadge testid="diagnosis-rain-demo-badge">{t("wxDemo")}</DemoBadge>}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
            <Card icon={Ban} title={t("dgAvoid")} tone="text-[var(--kb-terracotta)]" testid="diagnosis-card-avoid">
              <ul className="grid gap-2">
                {r.avoid.map((a, i) => <li key={i} className="flex gap-3 text-lg leading-relaxed"><AlertTriangle className="w-5 h-5 mt-1 shrink-0 text-[var(--kb-terracotta)]" />{p(a)}</li>)}
              </ul>
            </Card>
          </>
        ) : (
          <Card icon={HelpCircle} title={t("dgIssue")} testid="diagnosis-card-unsure">
            <p className="text-xl leading-relaxed" data-testid="diagnosis-unsure">{t("dgUnsure")}</p>
          </Card>
        )}

        <Card icon={Phone} title={t("dgContacts")} testid="diagnosis-card-contacts">
          <ul className="grid gap-3">{d.contacts.map((c) => <ContactRow key={c.id} c={c} />)}</ul>
        </Card>

        <Link to="/check" data-testid="diagnosis-new-check-link" className="kb-press inline-flex items-center justify-center gap-2 rounded-full border-2 border-[var(--kb-forest)] bg-white h-14 text-lg font-semibold text-[var(--kb-forest)]">
          {t("dgNew")}
        </Link>
      </div>
    </AppShell>
  );
}
