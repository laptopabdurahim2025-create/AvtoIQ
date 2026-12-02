import React from "react";
import { useUISettings } from "../context/UISettingsContext";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";
import { UISettingsDrawer } from "./UISettingsDrawer";

export function Layout({ children }: { children: React.ReactNode }) {
  const { navPosition } = useUISettings();

  if (navPosition === "sidebar") {
    return (
      <div className="app-shell flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row dark:bg-slate-950 dark:text-slate-100">
        <Navbar />
        <UISettingsDrawer />
        <div className="flex min-w-0 flex-1 flex-col">
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar />
      <UISettingsDrawer />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
