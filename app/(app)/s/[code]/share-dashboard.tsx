"use client";

import { useEffect, useState } from "react";
import { KundaliDashboard } from "@/components/kundali-dashboard";

export function ShortShareDashboard({ code }: { code: string }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.pathname = "/kundali";
    url.search = "";
    url.searchParams.set("s", code);
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    setReady(true);
  }, [code]);

  if (!ready) return null;
  return <KundaliDashboard />;
}
