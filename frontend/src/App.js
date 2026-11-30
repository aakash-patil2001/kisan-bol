import "@/App.css";
import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { AppProvider, STEP_ROUTES, useApp } from "@/context/AppContext";
import Landing from "@/pages/Landing";
import LanguageSelect from "@/pages/LanguageSelect";
import Phone from "@/pages/Phone";
import AboutYou from "@/pages/AboutYou";
import FarmDetails from "@/pages/FarmDetails";
import Crops from "@/pages/Crops";
import Dashboard from "@/pages/Dashboard";
import LastSeason from "@/pages/LastSeason";
import Learn from "@/pages/Learn";
import CheckCrop from "@/pages/CheckCrop";
import DiagnosisResult from "@/pages/DiagnosisResult";
import ComingSoon from "@/pages/ComingSoon";
import { Loader } from "@/components/Loader";

function Guard({ allow, children }) {
  const { ready, farmer, content } = useApp();
  if (!ready || !content) return <Loader />;
  if (!farmer) return <Navigate to="/language" replace />;
  if (!allow.includes(farmer.step)) return <Navigate to={STEP_ROUTES[farmer.step] || "/"} replace />;
  return children;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function App() {
  return (
    <div className="App">
      <AppProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/language" element={<LanguageSelect />} />
            <Route path="/phone" element={<Phone />} />
            <Route path="/about-you" element={<Guard allow={["intro"]}><AboutYou /></Guard>} />
            <Route path="/farm" element={<Guard allow={["farm"]}><FarmDetails /></Guard>} />
            <Route path="/crops" element={<Guard allow={["crop", "dashboard"]}><Crops /></Guard>} />
            <Route path="/dashboard" element={<Guard allow={["dashboard"]}><Dashboard /></Guard>} />
            <Route path="/last-season" element={<Guard allow={["dashboard"]}><LastSeason /></Guard>} />
            <Route path="/learn" element={<Guard allow={["dashboard"]}><Learn /></Guard>} />
            <Route path="/check" element={<Guard allow={["dashboard"]}><CheckCrop /></Guard>} />
            <Route path="/check/:id" element={<Guard allow={["dashboard"]}><DiagnosisResult /></Guard>} />
            <Route path="/coming-soon" element={<Guard allow={["outside"]}><ComingSoon /></Guard>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster position="top-center" richColors toastOptions={{ style: { fontFamily: "Mukta", fontSize: 16 } }} />
      </AppProvider>
    </div>
  );
}

export default App;
