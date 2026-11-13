import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, MapPin } from "lucide-react";
import { Logo } from "@/components/Loader";
import { STEP_ROUTES, useApp } from "@/context/AppContext";

const CTA = ["Get Started", "शुरू करें", "सुरुवात करा"];
const TAGLINES = [
  { text: "When the farmer speaks, the farmer grows.", lang: "en" },
  { text: "किसान बोलेगा, तो किसान बढ़ेगा।", lang: "hi" },
  { text: "शेतकरी बोलेल, तर शेतकरी प्रगती करेल।", lang: "mr" },
];

const RotatingCta = ({ onClick }) => {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return undefined;
    const id = setInterval(() => setI((x) => (x + 1) % CTA.length), 1000);
    return () => clearInterval(id);
  }, [reduce]);
  return (
    <button
      onClick={onClick}
      data-testid="landing-get-started-button"
      aria-label="Get Started / शुरू करें / सुरुवात करा"
      className="kb-press group inline-flex items-center justify-between gap-4 w-full sm:w-auto sm:min-w-[300px] rounded-full bg-[var(--kb-forest)] hover:bg-[var(--kb-leaf)] text-[var(--kb-cream)] pl-8 pr-2 h-16 text-xl font-semibold shadow-[0_12px_30px_-12px_rgba(27,59,43,0.6)]"
    >
      <span className="relative h-10 overflow-hidden flex-1 text-left" aria-live="off">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={i}
            data-testid="landing-cta-label"
            className="absolute inset-0 leading-10 whitespace-nowrap"
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -16, opacity: 0 }}
            transition={{ duration: 0.28 }}
          >
            {CTA[i]}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="grid place-items-center w-12 h-12 rounded-full bg-[var(--kb-wheat)] text-[var(--kb-forest)] transition-transform duration-200 group-hover:translate-x-1">
        <ArrowRight className="w-6 h-6" />
      </span>
    </button>
  );
};

export default function Landing() {
  const nav = useNavigate();
  const { farmer, t } = useApp();
  return (
    <main className="min-h-screen bg-[var(--kb-cream)] kb-grain" data-testid="landing-page">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 py-6 lg:py-10 grid lg:grid-cols-2 gap-8 lg:gap-16 items-center min-h-screen">
        <div className="order-2 lg:order-1">
          <div className="hidden lg:block mb-14"><Logo /></div>
          <p className="kb-rise inline-flex items-center gap-2 rounded-full bg-[var(--kb-sand)] border border-[#E0D7C6] px-4 py-1.5 text-sm font-semibold text-[var(--kb-leaf)]">
            <MapPin className="w-4 h-4" /> Nashik · नाशिक
          </p>
          <h1 className="kb-rise font-display text-[var(--kb-forest)] text-6xl sm:text-7xl lg:text-8xl leading-[0.95] mt-5" style={{ animationDelay: "80ms" }}>
            Kisan Bol
          </h1>
          <div className="mt-6 space-y-2 border-l-4 border-[var(--kb-ochre)] pl-5">
            {TAGLINES.map((tl, idx) => (
              <p
                key={tl.lang}
                lang={tl.lang}
                data-testid={`landing-tagline-${tl.lang}`}
                className={`kb-rise leading-relaxed ${idx === 0 ? "text-xl sm:text-2xl font-semibold text-[#1A241E]" : "text-lg sm:text-xl text-[#4A5850]"}`}
                style={{ animationDelay: `${160 + idx * 90}ms` }}
              >
                {tl.text}
              </p>
            ))}
          </div>
          <div className="mt-10 flex flex-col sm:flex-row gap-3 kb-rise" style={{ animationDelay: "460ms" }}>
            <RotatingCta onClick={() => nav("/language")} />
            {farmer && (
              <button
                onClick={() => nav(STEP_ROUTES[farmer.step] || "/language")}
                data-testid="landing-continue-button"
                className="kb-press rounded-full border-2 border-[var(--kb-forest)] px-6 h-16 text-lg font-semibold text-[var(--kb-forest)] hover:bg-white"
              >
                {t("continueAs", { name: farmer.name || `+91 ${farmer.phone}` })}
              </button>
            )}
          </div>
        </div>
        <div className="order-1 lg:order-2 relative">
          <div className="lg:hidden mb-5"><Logo /></div>
          <div className="relative mx-auto max-w-md lg:max-w-none">
            <div className="overflow-hidden rounded-t-[999px] rounded-b-[2.5rem] aspect-[4/4] sm:aspect-[4/5] border-[6px] border-white shadow-[0_30px_60px_-30px_rgba(27,59,43,0.5)]">
              <img src="/images/hero.jpg" alt="Farmer with oxen in a green field" className="w-full h-full object-cover" />
            </div>
            <div className="absolute -bottom-5 left-4 sm:-left-6 rounded-2xl bg-white/85 backdrop-blur-md border border-white px-4 py-3 shadow-lg">
              <p className="font-display text-lg text-[var(--kb-forest)] leading-tight">बोलेगा किसान</p>
              <p className="text-sm text-[#4A5850]">English · हिंदी · मराठी</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
