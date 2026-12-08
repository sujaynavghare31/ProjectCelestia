"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  ADVANCED_ANALYSIS_GROUPS,
  DASHBOARD_TABS,
  PRIMARY_DASHBOARD_TABS,
  type DashboardTab,
} from "@/components/dashboard/dashboard-tabs-config";

export default function DashboardTabBar({
  selectedTab,
  myDashboardEnabled,
  onSelect,
  onMyDashboardEnabledChange,
}: {
  selectedTab: DashboardTab;
  myDashboardEnabled: boolean;
  onSelect: (tab: DashboardTab) => void;
  onMyDashboardEnabledChange: (enabled: boolean) => void;
}) {
  const [advancedMenuOpen, setAdvancedMenuOpen] = useState(false);
  const advancedMenuRef = useRef<HTMLDivElement>(null);
  const advancedMenuTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      onMyDashboardEnabledChange(window.localStorage.getItem("celestia-my-dashboard-enabled") === "1");
    } catch {
      // Storage can be unavailable in private browsing contexts.
    }
  }, [onMyDashboardEnabledChange]);

  useEffect(() => {
    if (!advancedMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!advancedMenuRef.current?.contains(event.target as Node)) setAdvancedMenuOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAdvancedMenuOpen(false);
        advancedMenuTriggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [advancedMenuOpen]);

  const visiblePrimaryTabs = myDashboardEnabled
    ? [PRIMARY_DASHBOARD_TABS[0], { id: "my" as DashboardTab, label: "My Dashboard" }, ...PRIMARY_DASHBOARD_TABS.slice(1)]
    : PRIMARY_DASHBOARD_TABS;
  const selectedAdvancedTabLabel = ADVANCED_ANALYSIS_GROUPS
    .flatMap(({ tabs }) => tabs)
    .some(({ id }) => id === selectedTab)
    ? DASHBOARD_TABS.find(({ id }) => id === selectedTab)?.label
    : null;

  return (
    <nav aria-label="Kundali analysis" className="flex min-w-0 items-center gap-2 border-b border-border">
      <div role="tablist" aria-label="Primary analysis tabs" className="no-scrollbar flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto overscroll-x-contain scroll-smooth">
        {visiblePrimaryTabs.map(({ id, label }) => (
          <button
            key={id}
            id={`kundali-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={selectedTab === id}
            aria-controls="kundali-tab-panel"
            onMouseEnter={() => {
              if (id === "kp") void import("@/components/kp/KpTab");
            }}
            onClick={() => onSelect(id)}
            className={`relative min-h-10 shrink-0 whitespace-nowrap px-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:transition-colors md:px-2.5 md:py-1.5 md:text-[13px] ${selectedTab === id ? "font-semibold text-[#B84E2E] after:bg-[#C05A3A]" : "text-muted-foreground after:bg-transparent hover:text-foreground hover:after:bg-border"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div ref={advancedMenuRef} className="relative z-20 shrink-0 border-l border-border/70 pl-2">
        <button
          ref={advancedMenuTriggerRef}
          id="kundali-tab-advanced"
          type="button"
          aria-haspopup="menu"
          aria-expanded={advancedMenuOpen}
          aria-controls="advanced-analysis-menu"
          aria-label={selectedAdvancedTabLabel ? `In-Depth Analysis: ${selectedAdvancedTabLabel}` : "Advanced In-Depth Analysis"}
          onClick={() => setAdvancedMenuOpen((open) => !open)}
          className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 xl:px-3 xl:text-sm ${selectedAdvancedTabLabel ? "border-[#C05A3A]/50 bg-[#FBE6DA] text-[#A9472A] hover:bg-[#F8DCCD] dark:border-[#C05A3A]/60 dark:bg-[#C05A3A]/15 dark:text-orange-200 dark:hover:bg-[#C05A3A]/25" : "border-[#C05A3A]/30 bg-[#FDF2EC]/80 text-[#B44E2F] hover:bg-[#FBE6DA] dark:bg-[#C05A3A]/10 dark:text-orange-200 dark:hover:bg-[#C05A3A]/20"}`}
        >
          <span className="hidden xl:inline">{selectedAdvancedTabLabel ? `✦ In-Depth: ${selectedAdvancedTabLabel}` : "✦ Advanced In-Depth Analysis"} ▾</span>
          <span className="xl:hidden">{selectedAdvancedTabLabel ? `In-Depth: ${selectedAdvancedTabLabel}` : "In-Depth Analysis"} ▾</span>
          <ChevronDown aria-hidden="true" className="size-3.5 shrink-0" />
        </button>
        {advancedMenuOpen && (
          <div
            id="advanced-analysis-menu"
            role="menu"
            aria-label="Advanced In-Depth Analysis"
            className="absolute right-0 top-full mt-2 grid max-h-[min(80dvh,42rem)] w-[min(92vw,42rem)] grid-cols-1 gap-4 overflow-y-auto rounded-2xl border border-border bg-card p-3 text-card-foreground shadow-xl sm:p-4 md:grid-cols-2"
          >
            {ADVANCED_ANALYSIS_GROUPS.map(({ title, tabs }) => (
              <section key={title} aria-label={title} className="min-w-0">
                <h2 className="text-sm font-semibold">{title}</h2>
                <div className="mt-2 space-y-1">
                  {tabs.map(({ id, subtitle }) => {
                    const label = DASHBOARD_TABS.find((tab) => tab.id === id)?.label ?? id;
                    const active = selectedTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="menuitem"
                        aria-current={active ? "page" : undefined}
                        onClick={() => {
                          onSelect(id);
                          setAdvancedMenuOpen(false);
                          advancedMenuTriggerRef.current?.focus();
                        }}
                        className={`flex w-full min-w-0 items-start justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/40 ${active ? "bg-[#FDF2EC] text-[#A9472A] dark:bg-[#C05A3A]/15 dark:text-orange-200" : "hover:bg-muted"}`}
                      >
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold">{label}</span>
                          <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{subtitle}</span>
                        </span>
                        {active && <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#C05A3A]" />}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
            <label className="col-span-full flex cursor-pointer items-center gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={myDashboardEnabled}
                onChange={(event) => {
                  const next = event.target.checked;
                  onMyDashboardEnabledChange(next);
                  try {
                    window.localStorage.setItem("celestia-my-dashboard-enabled", next ? "1" : "0");
                  } catch {
                    // Storage can be unavailable in private browsing contexts.
                  }
                  if (next) onSelect("my");
                  else if (selectedTab === "my") onSelect("core");
                }}
              />
              <span>Pin <strong className="text-foreground">My Dashboard</strong> beside Core Dashboard</span>
            </label>
          </div>
        )}
      </div>
    </nav>
  );
}
