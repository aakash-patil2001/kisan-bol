import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { useApp } from "@/context/AppContext";
import { translate } from "@/lib/i18n";

const OPTIONS = [
  { id: "en", label: "English", sub: "Simple English" },
  { id: "hi", label: "हिंदी", sub: "Hindi" },
  { id: "mr", label: "मराठी", sub: "Marathi" },
];

export default function LanguageSelect() {
  const { lang, setLang, t } = useApp();
  const nav = useNavigate();
  const [chosen, setChosen] = useState(localStorage.getItem("kb_lang") ? lang : null);
  return (
    <main className="min-h-screen bg-[var(--kb-cream)]" data-testid="language-page">
      <div className="mx-auto max-w-xl px-5 pb-12">
        <TopBar back="/" />
        <div className="mt-6 space-y-1">
          {["en", "hi", "mr"].map((l, i) => (
            <p
              key={l}
              lang={l}
              className={i === 0 ? "font-display text-3xl sm:text-4xl text-[var(--kb-forest)] leading-snug" : "text-xl text-[#4A5850] leading-relaxed"}
            >
              {translate(l, "langQuestion")}
            </p>
          ))}
        </div>
        <div className="mt-8 grid gap-4" role="radiogroup">
          {OPTIONS.map((o) => {
            const active = chosen === o.id;
            return (
              <button
                key={o.id}
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setChosen(o.id);
                  setLang(o.id);
                }}
                data-testid={`language-select-card-${o.id}`}
                className={`kb-press flex items-center justify-between rounded-3xl border-2 px-6 py-6 text-left ${
                  active ? "border-[var(--kb-terracotta)] bg-white shadow-[0_10px_30px_-15px_rgba(200,90,50,0.6)]" : "border-[#E0D7C6] bg-white/70 hover:border-[var(--kb-sage)]"
                }`}
              >
                <span>
                  <span className="block text-3xl font-bold text-[var(--kb-forest)] leading-relaxed">{o.label}</span>
                  <span className="block text-base text-[#708277]">{o.sub}</span>
                </span>
                <span className={`grid place-items-center w-10 h-10 rounded-full border-2 ${active ? "bg-[var(--kb-terracotta)] border-[var(--kb-terracotta)] text-white" : "border-[#D6CBB5]"}`}>
                  {active && <Check className="w-5 h-5" />}
                </span>
              </button>
            );
          })}
        </div>
        <button
          disabled={!chosen}
          onClick={() => nav("/phone")}
          data-testid="language-continue-button"
          className="kb-press mt-8 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--kb-forest)] disabled:opacity-40 text-[var(--kb-cream)] h-16 text-xl font-semibold"
        >
          {t("continue")} <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </main>
  );
}
