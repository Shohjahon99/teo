import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { publicReady } from "@/lib/ready";
import { SITE_URL } from "@/lib/site";
import { TEMPLATES } from "@/lib/templates";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const ready = await publicReady();
  return [
    "",
    "/new",
    "/qollanma",
    "/katalog",
    ...TEMPLATES.map(({ slug }) => `/katalog/${slug}`),
    ...(ready.length ? ["/tayyor"] : []),
    ...ready.map(({ id }) => `/tayyor/${id}`),
    "/narxlar",
    "/aloqa",
    "/oferta",
    "/maxfiylik",
  ].map((path) => ({ url: SITE_URL + path }));
}
