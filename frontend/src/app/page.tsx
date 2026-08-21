"use client";

import dynamic from "next/dynamic";

const ChildDashboardPage = dynamic(() => import("./child-dashboard/page"), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen bg-[#07080e] flex items-center justify-center text-slate-400 text-xs font-semibold">
      <span>✨ Harmony AI Dashboard Loading...</span>
    </div>
  ),
});

export default function Home() {
  return <ChildDashboardPage />;
}
