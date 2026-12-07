import { Suspense } from "react";
import { GuestGuideApp } from "@/components/guide/GuestGuideApp";

function GuideLoadingFallback() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F4EE] px-6 text-center">
      <div className="flex flex-col items-center gap-4">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#E5DFD3] border-t-[#233B2E]" />
        <p className="font-serif text-2xl tracking-wide text-[#1C1E1C]">
          Casa del Pantano
        </p>
        <p className="text-xs uppercase tracking-[0.2em] text-[#5A625A]">
          Guest Guide
        </p>
      </div>
    </div>
  );
}

export default function GuidePage() {
  return (
    <Suspense fallback={<GuideLoadingFallback />}>
      <GuestGuideApp />
    </Suspense>
  );
}
