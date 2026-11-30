import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Bug, Camera, HelpCircle, ImagePlus, Leaf, Loader2, Mic, Mountain, RefreshCw, ScanSearch, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { ListenButton } from "@/components/ListenButton";
import { useApp } from "@/context/AppContext";
import { api } from "@/lib/api";
import { pick } from "@/lib/i18n";
import { analyzeImage, compressImage, listDiagnoses, CATEGORIES } from "@/lib/diagnosis";

const LOCALE = { en: "en-IN", hi: "hi-IN", mr: "mr-IN" };
const CAT_ICON = { crop_leaf: Leaf, soil: Mountain, insect: Bug, not_sure: HelpCircle };

export const BackToFarm = () => {
  const { t } = useApp();
  return (
    <Link to="/dashboard" data-testid="back-to-farm-link" className="kb-press inline-flex items-center gap-2 rounded-full bg-white border border-[#E0D7C6] px-4 h-11 font-semibold text-[var(--kb-forest)]">
      <ArrowLeft className="w-4 h-4" /> {t("back")}
    </Link>
  );
};

const QuestionField = ({ value, onChange }) => {
  const { t } = useApp();
  const [hint, setHint] = useState(false);
  const ref = useRef(null);
  return (
    <div>
      <p className="font-semibold text-[var(--kb-forest)]">{t("dgQuestion")}</p>
      <div className="mt-2 rounded-[20px] border-2 bg-white border-[#D6CBB5] focus-within:border-[var(--kb-ochre)] p-2 flex items-start gap-2">
        <button type="button" onClick={() => { ref.current?.focus(); setHint((h) => !h); }} data-testid="diagnosis-question-mic-button"
          aria-label={t("typeOrDictate")} className="kb-press grid place-items-center w-12 h-12 shrink-0 rounded-full bg-[var(--kb-sand)] text-[var(--kb-forest)]">
          <Mic className="w-5 h-5" />
        </button>
        <textarea ref={ref} rows={2} value={value} onChange={(e) => onChange(e.target.value)} maxLength={1000}
          placeholder={t("dgQuestionPh")} data-testid="diagnosis-question-input"
          className="flex-1 resize-none bg-transparent px-2 pt-2 text-lg leading-relaxed text-[#1A241E] placeholder:text-[#708277] outline-none" />
      </div>
      <p className="mt-1 text-sm text-[#4A5850]">{t("typeOrDictate")}</p>
      {hint && (
        <p data-testid="diagnosis-question-dictation-hint" className="mt-2 rounded-2xl px-4 py-3 text-base leading-relaxed bg-[#FBEFD9] text-[#6B3A0F] kb-rise">
          <Mic className="inline w-4 h-4 mr-1 -mt-0.5" /> {t("dictateHint")}
        </p>
      )}
    </div>
  );
};

const History = ({ items }) => {
  const { t, lang } = useApp();
  return (
    <section className="mt-10" data-testid="diagnosis-history">
      <h2 className="font-display text-2xl text-[var(--kb-forest)]">{t("dgHistory")}</h2>
      {items.length === 0 ? (
        <p className="mt-2 text-base text-[#4A5850]" data-testid="diagnosis-history-empty">{t("dgHistoryEmpty")}</p>
      ) : (
        <ul className="mt-4 grid sm:grid-cols-2 gap-3">
          {items.map((d) => (
            <li key={d.id}>
              <Link to={`/check/${d.id}`} data-testid={`diagnosis-history-item-${d.id}`} className="kb-press kb-card flex items-center gap-3 p-3 hover:bg-[var(--kb-sand)]">
                <img src={d.thumb} alt="" className="w-16 h-16 rounded-xl object-cover shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#708277]">
                    {new Date(d.created_at).toLocaleDateString(LOCALE[lang], { day: "numeric", month: "short", year: "numeric" })} · {t(`cat_${d.category}`)}
                  </p>
                  <p className="text-base font-semibold text-[#1A241E] line-clamp-2">{d.result.status === "ok" ? pick(d.result.issue, lang) : t("dgUnsure")}</p>
                </div>
                <ChevronRight className="w-5 h-5 text-[#708277] shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default function CheckCrop() {
  const { t, lang, farmer, content } = useApp();
  const nav = useNavigate();
  const cameraRef = useRef(null);
  const galleryRef = useRef(null);
  const [photo, setPhoto] = useState(null); // { image, thumb }
  const [category, setCategory] = useState(null);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    api.get(`/farmers/${farmer.id}/progress`).then((r) => setStage(r.data.current)).catch(() => {});
    listDiagnoses(farmer.id).then(setHistory).catch(() => {});
  }, [farmer.id]);

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const [image, thumb] = await Promise.all([compressImage(file, 1280, 0.8), compressImage(file, 240, 0.7)]);
      setPhoto({ image, thumb });
    } catch {
      toast.error(t("dgPhotoError"));
    }
  };

  const submit = async () => {
    if (!category) return toast(t("dgPickCategory"));
    setBusy(true);
    try {
      const d = await analyzeImage({ farmerId: farmer.id, ...photo, category, question: question.trim(), language: lang });
      nav(`/check/${d.id}`, { state: { diagnosis: d } });
    } catch {
      toast.error(t("somethingWrong"));
      setBusy(false);
    }
  };

  const cropName = farmer.selected_crop ? pick(content.crops[farmer.selected_crop]?.name, lang) : null;
  const stageName = stage ? pick(content.lifecycle.find((s) => s.id === stage)?.name, lang) : null;

  if (busy) {
    return (
      <AppShell testid="check-crop-page">
        <div className="min-h-[60vh] grid place-items-center text-center" data-testid="diagnosis-loading">
          <div>
            <div className="relative mx-auto w-48 h-48 rounded-[28px] overflow-hidden shadow-lg">
              <img src={photo.image} alt="" className="w-full h-full object-cover" />
              <div className="absolute inset-x-0 h-1 bg-[var(--kb-wheat)] shadow-[0_0_18px_6px_rgba(242,201,76,0.7)] kb-scan" />
            </div>
            <p className="mt-6 inline-flex items-center gap-2 font-display text-2xl text-[var(--kb-forest)]">
              <Loader2 className="w-6 h-6 animate-spin" /> {t("dgChecking")}
            </p>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell testid="check-crop-page">
      <BackToFarm />
      <section className="mt-5 kb-rise max-w-2xl">
        <p className="kb-eyebrow text-[var(--kb-ochre)]">Kisan Bol</p>
        <h1 className="mt-2 font-display text-4xl sm:text-5xl text-[var(--kb-forest)] leading-[1.08]" data-testid="check-crop-title">{t("dgTitle")}</h1>
        <p className="mt-2 text-lg text-[#4A5850]">{t("dgSub")}</p>
        <div className="mt-3"><ListenButton text={`${t("dgTitle")}. ${t("dgSub")}`} testid="tts-listen-check-intro" /></div>
      </section>

      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} data-testid="diagnosis-camera-input" />
      <input ref={galleryRef} type="file" accept="image/*" className="hidden" onChange={onFile} data-testid="diagnosis-gallery-input" />

      <div className="mt-6 max-w-2xl grid gap-6">
        {!photo ? (
          <div className="grid sm:grid-cols-2 gap-3">
            <button type="button" onClick={() => cameraRef.current?.click()} data-testid="diagnosis-take-photo-button"
              className="kb-press flex flex-col items-center justify-center gap-3 rounded-[22px] bg-[var(--kb-forest)] text-[var(--kb-cream)] h-40 text-xl font-semibold shadow-[0_24px_50px_-28px_rgba(27,59,43,0.7)]">
              <Camera className="w-10 h-10 text-[var(--kb-wheat)]" /> {t("dgTake")}
            </button>
            <button type="button" onClick={() => galleryRef.current?.click()} data-testid="diagnosis-upload-button"
              className="kb-press flex flex-col items-center justify-center gap-3 rounded-[22px] border-2 border-[var(--kb-forest)] bg-white text-[var(--kb-forest)] h-40 text-xl font-semibold">
              <ImagePlus className="w-10 h-10" /> {t("dgUpload")}
            </button>
          </div>
        ) : (
          <>
            <div className="kb-card overflow-hidden">
              <img src={photo.image} alt="" className="w-full max-h-[360px] object-contain bg-[#0F2419]" data-testid="diagnosis-photo-preview" />
              <div className="p-3 flex justify-end">
                <button type="button" onClick={() => galleryRef.current?.click()} data-testid="diagnosis-change-photo-button"
                  className="kb-press inline-flex items-center gap-2 rounded-full border-2 border-[var(--kb-forest)] px-4 h-11 font-semibold text-[var(--kb-forest)]">
                  <RefreshCw className="w-4 h-4" /> {t("dgRetake")}
                </button>
              </div>
            </div>

            <div>
              <p className="font-semibold text-[var(--kb-forest)] text-lg">{t("dgWhat")}</p>
              <div className="mt-2 grid grid-cols-2 gap-3" role="radiogroup">
                {CATEGORIES.map((c) => {
                  const Icon = CAT_ICON[c];
                  const on = category === c;
                  return (
                    <button key={c} type="button" role="radio" aria-checked={on} onClick={() => setCategory(c)} data-testid={`diagnosis-category-${c}`}
                      className={`kb-press flex items-center gap-3 rounded-[18px] border-2 px-4 h-16 text-lg font-semibold text-left ${on ? "border-[var(--kb-leaf)] bg-[#E3EFE6] text-[var(--kb-forest)]" : "border-[#E0D7C6] bg-white text-[#1A241E]"}`}>
                      <Icon className="w-6 h-6 shrink-0" /> {t(`cat_${c}`)}
                    </button>
                  );
                })}
              </div>
            </div>

            {(cropName || stageName) && (
              <div className="rounded-[18px] bg-[var(--kb-sand)] px-4 py-3" data-testid="diagnosis-prefill">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#708277]">{t("dgFromProfile")}</p>
                <p className="mt-1 text-base text-[#1A241E]">
                  {cropName && <><span className="font-semibold">{t("crop")}:</span> <span data-testid="diagnosis-prefill-crop">{cropName}</span></>}
                  {cropName && " · "}
                  <span className="font-semibold">{t("stage")}:</span> <span data-testid="diagnosis-prefill-stage">{stageName || t("notStarted")}</span>
                </p>
              </div>
            )}

            <QuestionField value={question} onChange={setQuestion} />

            <button type="button" onClick={submit} data-testid="diagnosis-submit-button"
              className="kb-press inline-flex items-center justify-center gap-2 rounded-full bg-[var(--kb-terracotta)] hover:bg-[#B24E2A] text-white h-14 text-lg font-semibold">
              <ScanSearch className="w-5 h-5" /> {t("dgSubmit")}
            </button>
          </>
        )}
      </div>

      <History items={history} />
    </AppShell>
  );
}
