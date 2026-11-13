import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Info, Loader2, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { TopBar } from "@/components/TopBar";
import { STEP_ROUTES, useApp } from "@/context/AppContext";
import { api } from "@/lib/api";

export default function Phone() {
  const { t, lang, setFarmer } = useApp();
  const nav = useNavigate();
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError(t("phoneInvalid"));
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post("/farmers/session", { phone, language: lang });
      let f = data.farmer;
      if (data.existing && f.language !== lang) {
        f = (await api.patch(`/farmers/${f.id}`, { language: lang })).data;
      }
      setFarmer(f);
      if (data.existing && f.name) toast.success(t("welcomeBack", { name: f.name }));
      nav(STEP_ROUTES[f.step] || "/about-you");
    } catch {
      setError(t("somethingWrong"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--kb-cream)]" data-testid="phone-page">
      <div className="mx-auto max-w-xl px-5 pb-12">
        <TopBar back="/language" />
        <span className="mt-6 grid place-items-center w-14 h-14 rounded-2xl bg-[var(--kb-sand)] text-[var(--kb-leaf)]">
          <Smartphone className="w-7 h-7" />
        </span>
        <h1 className="mt-4 font-display text-4xl text-[var(--kb-forest)] leading-snug">{t("phoneTitle")}</h1>
        <p className="mt-2 text-lg text-[#4A5850] leading-relaxed">{t("phoneSub")}</p>
        <form onSubmit={submit} className="mt-8">
          <div className="flex items-center rounded-3xl border-2 border-[#D6CBB5] bg-white focus-within:border-[var(--kb-ochre)] px-5 h-16">
            <span className="text-xl font-semibold text-[#4A5850] mr-3">+91</span>
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              maxLength={10}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value.replace(/\D/g, ""));
                setError("");
              }}
              placeholder={t("phonePlaceholder")}
              data-testid="phone-input"
              className="flex-1 bg-transparent text-2xl tracking-wider outline-none placeholder:text-lg placeholder:tracking-normal placeholder:text-[#9AA79F]"
            />
          </div>
          {error && <p className="mt-2 text-base font-semibold text-[var(--kb-terracotta)]" data-testid="phone-error">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            data-testid="phone-continue-button"
            className="kb-press mt-6 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--kb-forest)] text-[var(--kb-cream)] h-16 text-xl font-semibold disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
            {t("continue")} <ArrowRight className="w-5 h-5" />
          </button>
        </form>
        <p className="mt-6 flex gap-2 rounded-2xl bg-[#FBEFD9] px-4 py-3 text-base text-[#6B3A0F]" data-testid="phone-demo-note">
          <Info className="w-5 h-5 shrink-0 mt-0.5" /> {t("phoneNote")}
        </p>
      </div>
    </main>
  );
}
