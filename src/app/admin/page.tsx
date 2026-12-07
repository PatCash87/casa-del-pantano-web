import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Loader2 } from "lucide-react";
import { AdminAuthGate } from "@/components/admin/AdminAuthGate";

export const metadata: Metadata = {
  title: "Host Portal",
  description:
    "Private owner dashboard for Casa del Pantano direct bookings, security deposits, Airbnb pricing peg, and calendar blocks.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F4EE]">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#E5DFD3] bg-white text-[#233B2E]">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        </div>
      }
    >
      <AdminAuthGate />
    </Suspense>
  );
}
