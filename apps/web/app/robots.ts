import type { MetadataRoute } from "next";
import { SITE_BASE_URL } from "../lib/quantumMesh";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/tri-thuc", "/api/knowledge"],
        disallow: ["/api/chat", "/api/lead"],
      },
    ],
    sitemap: `${SITE_BASE_URL}/sitemap.xml`,
    host: SITE_BASE_URL,
  };
}
