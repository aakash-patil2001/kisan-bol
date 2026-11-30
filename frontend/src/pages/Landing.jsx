import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, BookOpen, GraduationCap, MapPin, MessageCircle } from "lucide-react";
import { Logo } from "@/components/Loader";
import { STEP_ROUTES, useApp } from "@/context/AppContext";

const CTA = ["Get Started", "शुरू करें", "सुरुवात करा"];
const TAGLINES = [
  { text: "When the farmer speaks, the farmer grows.", lang: "en" },
  { text: "बोलेगा किसान, तो बढ़ेगा किसान।", lang: "hi" },
  { text: "बोलेल शेतकरी, प्रगती करेल शेतकरी।", lang: "mr" },
];
const SLIDES = ["/images/plough.jpg", "/images/hero.jpg", "/images/women-farmers.jpg"];
const BENEFITS = [
  { n: "01", title: "b1Title", text: "b1Text", img: "/images/farmer-portrait.jpg", icon: MessageCircle },
  { n: "02", title: "b2Title", text: "b2Text", img: "/images/soybean.jpg", icon: BookOpen },
  { n: "03", title: "b3Title", text: "b3Text", img: "/images/fields.jpg", icon: GraduationCap },
];

const RotatingCta = ({ onClick, testid = "landing-get-started-button" }) => {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return undefined;
    const id = setInterval(() => setI((x) => (x + 1) % CTA.length), 1000);
    return () => clearInterval(id);
  }, [reduce]);
  return (
    <button onClick={onClick} data-testid={testid} aria-label="Get Started / शुरू करें / सुरुवात करा"
      className="kb-press group inline-flex items-center justify-between gap-4 w-full sm:w-auto sm:min-w-[300px] rounded-full bg-[var(--kb-wheat)] hover:bg-[#F5D46A] text-[var(--kb-forest)] pl-8 pr-2 h-16 text-xl font-bold shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)]">
      <span className="relative h-10 overflow-hidden flex-1 text-left">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={i} data-testid={testid === "landing-get-started-button" ? "landing-cta-label" : undefined}
            className="absolute inset-0 leading-10 whitespace-nowrap"
            initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} transition={{ duration: 0.28 }}>
            {CTA[i]}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="grid place-items-center w-12 h-12 rounded-full bg-[var(--kb-forest)] text-[var(--kb-wheat)] transition-transform duration-200 group-hover:translate-x-1">
        <ArrowRight className="w-6 h-6" />
      </span>
    </button>
  );
};

const HeroSlides = () => {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return undefined;
    const id = setInterval(() => setI((x) => (x + 1) % SLIDES.length), 6000);
    return () => clearInterval(id);
  }, [reduce]);
  return (
    <div className="absolute inset-0" aria-hidden="true">
      {SLIDES.map((src, idx) => (
        <img key={src} src={src} alt="" className={`absolute inset-0 w-full h-full object-cover object-[45%_80%] sm:object-center ${idx === i ? "opacity-100" : "opacity-0"} ${idx === i && !reduce ? "scale-105" : "scale-100"}`} style={{ transition: "opacity 1400ms ease, transform 7000ms ease-out" }} />
      ))}
      <div className="absolute inset-0 bg-[#0F2419]/10" />
      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(15,36,25,0.96)_0%,rgba(15,36,25,0.6)_38%,rgba(15,36,25,0)_72%)]" />
      <div className="absolute inset-x-0 top-0 h-32 bg-[linear-gradient(to_bottom,rgba(15,36,25,0.45),transparent)]" />
    </div>
  );
};

const Hero = ({ onStart }) => {
  const { farmer, t } = useApp();
  const nav = useNavigate();
  return (
    <section className="relative min-h-[100svh] flex flex-col text-[var(--kb-cream)] overflow-hidden" data-testid="landing-hero">
      <HeroSlides />
      <div className="relative mx-auto w-full max-w-6xl px-5 sm:px-8 pt-6 flex items-center justify-between">
        <Logo light />
        <span className="hidden sm:inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 backdrop-blur-md px-4 py-1.5 text-sm font-semibold">
          <MapPin className="w-4 h-4" /> Nashik · नाशिक
        </span>
      </div>
      <div className="relative mt-auto mx-auto w-full max-w-6xl px-5 sm:px-8 pb-12 sm:pb-16">
        <p className="kb-eyebrow text-[var(--kb-wheat)] kb-fade">{t("heroKicker")}</p>
        <h1 className="kb-rise font-display text-[4.5rem] sm:text-8xl lg:text-[9rem] leading-[0.9] mt-3" style={{ animationDelay: "120ms" }} data-testid="landing-brand">
          Kisan Bol
        </h1>
        <div className="mt-6 max-w-xl space-y-1.5 border-l-2 border-[var(--kb-wheat)] pl-5">
          {TAGLINES.map((tl, idx) => (
            <p key={tl.lang} lang={tl.lang} data-testid={`landing-tagline-${tl.lang}`} style={{ animationDelay: `${240 + idx * 110}ms` }}
              className={`kb-rise leading-relaxed ${idx === 0 ? "font-display text-2xl sm:text-3xl" : "text-lg sm:text-xl text-[var(--kb-cream)]/85"}`}>
              {tl.text}
            </p>
          ))}
        </div>
        <div className="mt-9 flex flex-col sm:flex-row sm:items-center gap-3 kb-rise" style={{ animationDelay: "620ms" }}>
          <RotatingCta onClick={onStart} />
          {farmer && (
            <button onClick={() => nav(STEP_ROUTES[farmer.step] || "/language")} data-testid="landing-continue-button"
              className="kb-press rounded-full border-2 border-white/60 bg-white/5 backdrop-blur-sm px-6 h-16 text-lg font-semibold hover:bg-white/15">
              {t("continueAs", { name: farmer.name || `+91 ${farmer.phone}` })}
            </button>
          )}
        </div>
        <p className="mt-4 text-sm text-[var(--kb-cream)]/75">{t("heroNote")}</p>
      </div>
    </section>
  );
};

const Benefits = () => {
  const { t } = useApp();
  return (
    <section className="mx-auto max-w-6xl px-5 sm:px-8 py-16 sm:py-24 space-y-16 sm:space-y-24" data-testid="landing-benefits">
      {BENEFITS.map((b, i) => (
        <article key={b.n} className={`grid md:grid-cols-2 gap-8 md:gap-14 items-center`} data-testid={`landing-benefit-${b.n}`}>
          <div className={`overflow-hidden rounded-[20px] aspect-[4/3] ${i % 2 ? "md:order-2" : ""}`}>
            <img src={b.img} alt="" loading="lazy" className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-700" />
          </div>
          <div>
            <p className="flex items-center gap-3 text-[var(--kb-ochre)]">
              <span className="font-display text-5xl leading-none">{b.n}</span>
              <span className="h-px flex-1 max-w-[80px] bg-[var(--kb-ochre)]/50" />
              <b.icon className="w-5 h-5" />
            </p>
            <h2 className="mt-4 font-display text-4xl sm:text-5xl text-[var(--kb-forest)] leading-[1.1]">{t(b.title)}</h2>
            <p className="mt-4 text-lg sm:text-xl leading-relaxed text-[#4A5850] max-w-md">{t(b.text)}</p>
          </div>
        </article>
      ))}
    </section>
  );
};

export default function Landing() {
  const nav = useNavigate();
  const start = () => nav("/language");
  return (
    <main className="min-h-screen bg-[var(--kb-cream)]" data-testid="landing-page">
      <Hero onStart={start} />
      <Benefits />
      <section className="bg-[var(--kb-forest)] text-[var(--kb-cream)] kb-grain">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-14 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-3xl sm:text-4xl leading-tight">Bolega Kisan, Toh Badhega Kisan.</p>
            <p className="mt-2 text-[var(--kb-cream)]/75">English · हिंदी · मराठी</p>
          </div>
          <RotatingCta onClick={start} testid="landing-footer-get-started-button" />
        </div>
      </section>
    </main>
  );
}
