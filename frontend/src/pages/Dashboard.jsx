import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { ListenButton } from "@/components/ListenButton";
import { DiaryCard } from "@/components/DiaryCard";
import { ProgressCard } from "@/components/ProgressCard";
import { SchemesPanel } from "@/components/SchemesPanel";
import { SchemeTracker } from "@/components/SchemeTracker";
import { useApp } from "@/context/AppContext";
import { api } from "@/lib/api";
import { pick } from "@/lib/i18n";

const CropBanner = () => {
  const { t, lang, farmer, content } = useApp();
  const nav = useNavigate();
  const crop = content.crops[farmer.selected_crop];
  return (
    <div className="flex items-center gap-4 rounded-3xl bg-white border border-[#E0D7C6] p-3 pr-4" data-testid="selected-crop-banner">
      <img src={crop.image} alt="" className="w-16 h-16 rounded-2xl object-cover" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-[#708277]">{t("myCrop")}</p>
        <p className="font-display text-2xl text-[var(--kb-forest)] leading-tight" data-testid="selected-crop-name">{pick(crop.name, lang)}</p>
      </div>
      <button onClick={() => nav("/crops")} data-testid="change-crop-button" className="kb-press inline-flex items-center gap-2 rounded-full border-2 border-[var(--kb-forest)] px-4 h-12 font-semibold text-[var(--kb-forest)] hover:bg-[var(--kb-sand)]">
        <RefreshCw className="w-4 h-4" /> {t("changeCrop")}
      </button>
    </div>
  );
};

export default function Dashboard() {
  const { t, farmer } = useApp();
  const [entries, setEntries] = useState([]);
  const [progress, setProgress] = useState(null);
  const [tracks, setTracks] = useState([]);
  const base = `/farmers/${farmer.id}`;

  const loadDiary = useCallback(() => {
    api.get(`${base}/diary`).then((r) => setEntries(r.data));
    api.get(`${base}/progress`).then((r) => setProgress(r.data));
  }, [base]);
  const loadTracks = useCallback(() => {
    api.get(`${base}/schemes`).then((r) => setTracks(r.data));
  }, [base]);

  useEffect(() => {
    loadDiary();
    loadTracks();
  }, [loadDiary, loadTracks, farmer.selected_crop]);

  const interested = async (schemeId) => {
    await api.post(`${base}/schemes`, { scheme_id: schemeId });
    loadTracks();
  };

  const greeting = t("greeting", { name: farmer.name });
  return (
    <main className="min-h-screen bg-[var(--kb-cream)] kb-grain" data-testid="dashboard-page">
      <div className="mx-auto max-w-6xl px-5 pb-16">
        <TopBar />
        <div className="grid lg:grid-cols-[1.3fr_1fr] gap-5 items-end mt-2">
          <div className="kb-rise">
            <h1 className="font-display text-4xl sm:text-5xl text-[var(--kb-forest)] leading-tight" data-testid="dashboard-greeting">{greeting}</h1>
            <p className="mt-1 text-base text-[#4A5850]">{[farmer.village, farmer.taluka, farmer.district].filter(Boolean).join(", ")}</p>
            <div className="mt-3"><ListenButton text={greeting} testid="tts-listen-greeting" /></div>
          </div>
          <CropBanner />
        </div>
        <div className="mt-8 grid lg:grid-cols-[1.3fr_1fr] gap-6 items-start">
          <div className="grid gap-6">
            <DiaryCard entries={entries} onAdded={loadDiary} />
            <ProgressCard progress={progress} />
          </div>
          <div className="grid gap-6">
            <SchemesPanel tracks={tracks} onInterested={interested} />
            <SchemeTracker tracks={tracks} onUpdated={loadTracks} />
          </div>
        </div>
      </div>
    </main>
  );
}
