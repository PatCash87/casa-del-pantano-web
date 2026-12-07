import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Printable Welcome & QR Card",
  description:
    "Private host print view for Casa del Pantano bilingual Wi-Fi and Guest Guide QR card.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function AdminGuidePrintLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
