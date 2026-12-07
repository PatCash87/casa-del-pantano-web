import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { PreferencesProvider } from "@/context/PreferencesContext";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://casadelpantanoes.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default:
      "Casa del Pantano — Nordic-Mediterranean Pine Forest Retreat | Embalse de San Juan, Madrid",
    template: "%s | Casa del Pantano",
  },
  description:
    "Book Casa del Pantano directly and save 10% vs Airbnb. Architect-renovated 5-bedroom designer house for up to 14 guests with elevated saltwater pool, 4 min from pine trails and 7 min from Embalse de San Juan beaches (VUT VT-15396).",
  keywords: [
    "Casa del Pantano",
    "Embalse de San Juan",
    "Pantano de San Juan",
    "San Martín de Valdeiglesias",
    "casa rural diseño Madrid",
    "luxury villa Madrid pine forest",
    "saltwater pool villa Madrid",
    "VUT VT-15396",
    "direct booking vacation rental Madrid",
  ],
  authors: [{ name: "Clara Bauza Casqueiro & Patrick Elliott" }],
  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: ["es_ES"],
    url: siteUrl,
    siteName: "Casa del Pantano",
    title:
      "Casa del Pantano — A Nordic-Mediterranean Oasis Among the Pines | Embalse de San Juan",
    description:
      "Reserve directly and save 10% vs Airbnb. 5 bedrooms, 10 beds (sleeps up to 14), elevated saltwater pool, shaded pergola, Starlink Wi-Fi & 7 min walk to Embalse de San Juan beaches.",
    images: [
      {
        url: "/images/photos/photo-31-rear-facade-pines.jpg",
        width: 2000,
        height: 1316,
        alt: "Casa del Pantano stepped brick and terracotta facade nestled beneath Mediterranean pines",
      },
      {
        url: "/images/photos/photo-20-pool-sun-deck.jpg",
        width: 2000,
        height: 1333,
        alt: "Elevated white saltwater pool tucked among the pine canopy at Casa del Pantano",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Casa del Pantano — Pine Forest Designer Retreat | Madrid",
    description:
      "Book direct & save 10% vs Airbnb. 5 bedrooms · 10 beds · Up to 14 guests · Elevated saltwater pool · Embalse de San Juan (VUT VT-15396).",
    images: ["/images/photos/photo-31-rear-facade-pines.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#F7F4EE",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[#F7F4EE] font-sans text-[#1C1E1C] antialiased selection:bg-[#233B2E] selection:text-[#F7F4EE]">
        <PreferencesProvider>
          {children}
          <WhatsAppButton />
        </PreferencesProvider>
      </body>
    </html>
  );
}
