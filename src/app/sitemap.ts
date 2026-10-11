import type { MetadataRoute } from "next";
import { SAREES } from "@/lib/catalog";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/sarees`, changeFrequency: "daily", priority: 0.9 },
    ...SAREES.map((s) => ({ url: `${SITE_URL}/sarees/${s.slug}`, lastModified: s.addedOn, changeFrequency: "weekly" as const, priority: 0.7 })),
  ];
}
