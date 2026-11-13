import { useNavigate } from "react-router-dom";
import { MapPin, Pencil, Sprout } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { ListenButton } from "@/components/ListenButton";
import { FieldRows } from "@/components/Loader";
import { useApp } from "@/context/AppContext";
import { api } from "@/lib/api";

export default function ComingSoon() {
  const { t, farmer, setFarmer } = useApp();
  const nav = useNavigate();
  const place = [farmer.village, farmer.taluka, farmer.district, farmer.state].filter(Boolean).join(", ");

  const edit = async () => {
    const { data } = await api.post(`/farmers/${farmer.id}/reset-location`);
    setFarmer(data);
    nav("/about-you");
  };

  return (
    <main className="min-h-screen bg-[var(--kb-cream)] kb-grain" data-testid="outside-nashik-coming-soon-banner">
      <div className="mx-auto max-w-xl px-5 pb-12">
        <TopBar />
        <div className="mt-6 rounded-[2rem] bg-[var(--kb-forest)] text-[var(--kb-cream)] p-7 sm:p-9 overflow-hidden relative kb-rise">
          <Sprout className="absolute -right-6 -top-6 w-40 h-40 text-white/5" />
          <span className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-[var(--kb-wheat)] text-[var(--kb-forest)]">
            <MapPin className="w-7 h-7" />
          </span>
          <h1 className="mt-5 font-display text-4xl leading-snug">{t("comingTitle")}</h1>
          <p className="mt-3 text-xl leading-relaxed text-[var(--kb-cream)]/90" data-testid="coming-soon-message">{t("comingMsg")}</p>
          <div className="mt-4"><ListenButton text={t("comingMsg")} dark testid="tts-listen-coming-soon" /></div>
          <div className="mt-6 rounded-2xl bg-white/10 px-4 py-3">
            <p className="text-sm text-[var(--kb-cream)]/70">{t("comingLoc")}</p>
            <p className="text-lg font-semibold" data-testid="coming-soon-location">{place || "—"}</p>
          </div>
        </div>
        <div className="mt-2"><FieldRows /></div>
        <button
          onClick={edit}
          data-testid="coming-soon-edit-location-button"
          className="kb-press mt-4 w-full inline-flex items-center justify-center gap-2 rounded-full border-2 border-[var(--kb-forest)] h-14 text-lg font-semibold text-[var(--kb-forest)] bg-white"
        >
          <Pencil className="w-5 h-5" /> {t("comingEdit")}
        </button>
      </div>
    </main>
  );
}
