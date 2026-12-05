"use client";

import { useState } from "react";
import Sidebar from "./Sidebar";
import TopbarPill from "./TopbarPill";

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const close = () => setDrawerOpen(false);

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
        <Sidebar />
      </aside>

      {/* Drawer mobile */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={close} />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 transition-transform duration-200 lg:hidden ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Sidebar onNavigate={close} />
      </aside>

      {/* Area konten utama */}
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:px-8">
        <TopbarPill onMenu={() => setDrawerOpen(true)} />
        <div className="mt-6">{children}</div>
      </main>
    </div>
  );
}
