import { NavLink } from "react-router-dom";
import { GraduationCap, Sprout } from "lucide-react";
import { Logo } from "@/components/Loader";
import { Settings } from "@/components/TopBar";
import { useApp } from "@/context/AppContext";

const ITEMS = [
  { to: "/dashboard", key: "navMyFarm", icon: Sprout, id: "my-farm" },
  { to: "/learn", key: "navLearn", icon: GraduationCap, id: "learn" },
];

const DesktopNav = () => {
  const { t } = useApp();
  return (
    <nav className="hidden lg:flex items-center gap-1 rounded-full bg-white border border-[#E0D7C6] p-1" aria-label="Main">
      {ITEMS.map(({ to, key, icon: Icon, id }) => (
        <NavLink key={to} to={to} data-testid={`nav-desktop-${id}`}
          className={({ isActive }) => `kb-press inline-flex items-center gap-2 rounded-full px-5 h-11 text-base font-semibold ${isActive ? "bg-[var(--kb-forest)] text-[var(--kb-cream)]" : "text-[var(--kb-forest)] hover:bg-[var(--kb-sand)]"}`}>
          <Icon className="w-4 h-4" /> {t(key)}
        </NavLink>
      ))}
    </nav>
  );
};

const BottomNav = () => {
  const { t } = useApp();
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--kb-cream)]/95 backdrop-blur-md border-t border-[#E0D7C6] pb-[env(safe-area-inset-bottom)]" aria-label="Main">
      <div className="mx-auto max-w-md grid grid-cols-2">
        {ITEMS.map(({ to, key, icon: Icon, id }) => (
          <NavLink key={to} to={to} data-testid={`nav-mobile-${id}`}
            className={({ isActive }) => `flex flex-col items-center justify-center gap-1 h-[68px] text-sm font-semibold ${isActive ? "text-[var(--kb-forest)]" : "text-[#708277]"}`}>
            {({ isActive }) => (
              <>
                <span className={`grid place-items-center w-14 h-8 rounded-full transition-colors ${isActive ? "bg-[var(--kb-wheat)]/60" : ""}`}>
                  <Icon className="w-5 h-5" />
                </span>
                {t(key)}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
};

export const AppShell = ({ children, testid }) => (
  <main className="min-h-screen bg-[var(--kb-cream)] kb-grain" data-testid={testid}>
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pb-28 lg:pb-16">
      <header className="flex items-center justify-between gap-3 py-4">
        <Logo small />
        <DesktopNav />
        <Settings />
      </header>
      {children}
    </div>
    <BottomNav />
  </main>
);
