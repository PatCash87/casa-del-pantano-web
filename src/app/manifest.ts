import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Casa del Pantano — Guest Guide",
    short_name: "Casa del Pantano",
    description:
      "Private digital guest guidebook for confirmed guests of Casa del Pantano at Embalse de San Juan, Madrid.",
    start_url: "/guide",
    scope: "/guide",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F7F4EE",
    theme_color: "#233B2E",
    icons: [
      {
        src: "/images/photos/photo-31-rear-facade-pines.jpg",
        sizes: "any",
        type: "image/jpeg",
      },
    ],
  };
}
