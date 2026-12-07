import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/legal"],
        disallow: ["/guide", "/admin", "/booking/", "/api/"],
      },
    ],
  };
}
