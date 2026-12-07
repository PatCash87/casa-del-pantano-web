import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: {
    absolute: "Guest Guide — Casa del Pantano",
  },
  description:
    "Private digital guest guidebook for confirmed guests of Casa del Pantano at Embalse de San Juan, Madrid.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#233B2E",
  width: "device-width",
  initialScale: 1,
};

export default function GuideLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#1C1E1C]">{children}</div>
  );
}
