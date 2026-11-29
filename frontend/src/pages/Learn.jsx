import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Cpu, Landmark } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { TechLibrary } from "@/components/TechLibrary";
import { SchemesList } from "@/components/SchemesPanel";
import { SchemeTracker } from "@/components/SchemeTracker";
import { EligibilityCheck } from "@/components/EligibilityCheck";
import { useApp } from "@/context/AppContext";
import { api } from "@/lib/api";

const TABS = [
  { id: "tech", key: "tabTech", icon: Cpu },
  { id: "schemes", key: "tabSchemes", icon: Landmark },
];

export default function Learn() {
  const { t, farmer } = useApp();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "schemes" ? "schemes" : "tech";
  const [tracks, setTracks] = useState([]);
  const base = `/farmers/${farmer.id}`;

  const loadTracks = useCallback(() => {
    api.get(`${base}/schemes`).then((r) => setTracks(r.data));
  }, [base]);

  useEffect(() => {
    loadTracks();
  }, [loadTracks]);

  const interested = async (schemeId) => {
    try {
      await api.post(`${base}/schemes`, { scheme_id: schemeId });
      loadTracks();
    } catch {
      toast.error(t("somethingWrong"));
    }
  };

  return (
    <AppShell testid="learn-page">
      <section className="mt-2 kb-rise">
        <p className="kb-eyebrow text-[var(--kb-ochre)]">Kisan Bol</p>
        <h1 className="mt-2 font-display text-4xl sm:text-5xl text-[var(--kb-forest)] leading-[1.08]" data-testid="learn-title">{t("learnTitle")}</h1>
        <p className="mt-2 text-lg text-[#4A5850] max-w-xl">{t("learnSub")}</p>
      </section>
      <div className="mt-6 grid grid-cols-2 gap-2 max-w-xl rounded-[20px] bg-[var(--kb-sand)] p-1.5" role="tablist">
        {TABS.map(({ id, key, icon: Icon }) => (
          <button key={id} role="tab" aria-selected={tab === id} data-testid={`learn-tab-${id}`}
            onClick={() => setParams(id === "tech" ? {} : { tab: id }, { replace: true })}
            className={`kb-press inline-flex items-center justify-center gap-2 rounded-[16px] h-14 text-base sm:text-lg font-semibold ${tab === id ? "bg-[var(--kb-forest)] text-[var(--kb-cream)] shadow" : "text-[var(--kb-forest)]"}`}>
            <Icon className="w-5 h-5" /> {t(key)}
          </button>
        ))}
      </div>
      <div className="mt-8">
        {tab === "tech" ? (
          <TechLibrary />
        ) : (
          <div className="grid lg:grid-cols-[1.5fr_1fr] gap-8 items-start">
            <div className="grid gap-10">
              <EligibilityCheck />
              <SchemesList tracks={tracks} onInterested={interested} />
            </div>
            <div className="lg:sticky lg:top-4"><SchemeTracker tracks={tracks} onUpdated={loadTracks} /></div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
