import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // Tayyor hujjatlarda mijoz ma'lumotlari bor — qidiruvga tushmasin.
    rules: { userAgent: "*", allow: "/", disallow: ["/plan/", "/api/", "/kabinet", "/mutaxassis", "/admin"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
