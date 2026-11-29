import { useNavigate } from "react-router-dom";
import { ArrowLeft, Settings2, LogOut, Check, History } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "@/components/Loader";
import { useApp } from "@/context/AppContext";
import { LANGS } from "@/lib/i18n";

const LANG_LABEL = { en: "English", hi: "हिंदी", mr: "मराठी" };

export const Settings = () => {
  const { t, lang, setLang, farmer, setFarmer } = useApp();
  const nav = useNavigate();
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          data-testid="settings-open-button"
          aria-label={t("settings")}
          className="kb-press grid place-items-center w-12 h-12 rounded-full bg-white border border-[#E0D7C6] text-[var(--kb-forest)]"
        >
          <Settings2 className="w-5 h-5" />
        </button>
      </SheetTrigger>
      <SheetContent className="bg-[var(--kb-cream)]" data-testid="settings-sheet">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl text-[var(--kb-forest)]">{t("settings")}</SheetTitle>
        </SheetHeader>
        <p className="mt-6 mb-2 font-semibold text-[#4A5850]">{t("language")}</p>
        <div className="grid gap-2">
          {LANGS.map((l) => (
            <button
              key={l}
              onClick={() => setLang(l)}
              data-testid={`settings-language-${l}`}
              className={`kb-press flex items-center justify-between rounded-2xl border-2 px-4 py-3 text-lg font-semibold ${
                lang === l ? "border-[var(--kb-leaf)] bg-white" : "border-[#E0D7C6] bg-white/60"
              }`}
            >
              {LANG_LABEL[l]}
              {lang === l && <Check className="w-5 h-5 text-[var(--kb-leaf)]" />}
            </button>
          ))}
        </div>
        {farmer && (
          <div className="mt-8">
            <p className="mb-2 font-semibold text-[#4A5850]">{t("farmProfile")}</p>
            <div className="rounded-2xl bg-white border border-[#E0D7C6] p-4 text-base" data-testid="settings-farmer-info">
              <p className="font-semibold">{farmer.name || "—"}</p>
              <p className="text-[#4A5850]">{[farmer.village, farmer.taluka, farmer.district].filter(Boolean).join(", ")}</p>
              <p className="text-[#4A5850]">+91 {farmer.phone}</p>
            </div>
            <button
              onClick={() => {
                nav("/last-season");
              }}
              data-testid="settings-last-season-button"
              className={`kb-press mt-4 flex w-full items-center gap-2 rounded-full border border-[#E0D7C6] bg-white px-4 py-3 font-semibold text-[var(--kb-forest)] ${farmer.step === "dashboard" ? "" : "hidden"}`}
            >
              <History className="w-4 h-4" /> {t("lsNavTitle")}
            </button>
            <button
              onClick={() => {
                nav("/");
                setTimeout(() => setFarmer(null), 0);
              }}
              data-testid="settings-switch-farmer-button"
              className="kb-press mt-4 flex items-center gap-2 rounded-full border border-[#E0D7C6] bg-white px-4 py-3 font-semibold text-[var(--kb-terracotta)]"
            >
              <LogOut className="w-4 h-4" /> {t("switchFarmer")}
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};

export const TopBar = ({ back }) => {
  const nav = useNavigate();
  const { t } = useApp();
  return (
    <header className="flex items-center justify-between gap-3 py-4">
      <div className="flex items-center gap-2">
        {back && (
          <button
            onClick={() => nav(back)}
            data-testid="topbar-back-button"
            aria-label={t("back")}
            className="kb-press grid place-items-center w-11 h-11 rounded-full bg-white border border-[#E0D7C6]"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        <Logo small />
      </div>
      <Settings />
    </header>
  );
};
