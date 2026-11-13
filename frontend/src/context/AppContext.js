import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { translate } from "@/lib/i18n";

const Ctx = createContext(null);

export const STEP_ROUTES = {
  intro: "/about-you",
  farm: "/farm",
  crop: "/crops",
  dashboard: "/dashboard",
  outside: "/coming-soon",
};

export function AppProvider({ children }) {
  const [lang, setLangState] = useState(localStorage.getItem("kb_lang") || "en");
  const [farmer, setFarmerState] = useState(null);
  const [content, setContent] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    api.get("/content").then((r) => setContent(r.data));
    const id = localStorage.getItem("kb_farmer");
    if (!id) {
      setReady(true);
      return;
    }
    api
      .get(`/farmers/${id}`)
      .then((r) => setFarmerState(r.data))
      .catch(() => localStorage.removeItem("kb_farmer"))
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setFarmer = useCallback((f) => {
    setFarmerState(f);
    if (f) localStorage.setItem("kb_farmer", f.id);
    else localStorage.removeItem("kb_farmer");
  }, []);

  const updateFarmer = useCallback(
    async (patch) => {
      const { data } = await api.patch(`/farmers/${farmer.id}`, patch);
      setFarmerState(data);
      return data;
    },
    [farmer],
  );

  const setLang = useCallback(
    async (l) => {
      setLangState(l);
      localStorage.setItem("kb_lang", l);
      if (farmer && farmer.language !== l) await updateFarmer({ language: l });
    },
    [farmer, updateFarmer],
  );

  const t = useCallback((k, v) => translate(lang, k, v), [lang]);

  return (
    <Ctx.Provider value={{ lang, setLang, farmer, setFarmer, updateFarmer, content, ready, t }}>
      {children}
    </Ctx.Provider>
  );
}

export const useApp = () => useContext(Ctx);
