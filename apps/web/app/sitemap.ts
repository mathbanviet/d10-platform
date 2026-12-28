import type { MetadataRoute } from "next";
import { getAllCasGuides } from "../lib/casGuides";
import { getAllPosts } from "../lib/posts";
import { QUANTUM_MESH_NODES, SITE_BASE_URL } from "../lib/quantumMesh";
import { getAllSgkBooks, getAllSgkSubPaths } from "../lib/sgkStore";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const corePages: MetadataRoute.Sitemap = [
    { url: `${SITE_BASE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_BASE_URL}/tri-thuc`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    { url: `${SITE_BASE_URL}/giai-sgk`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    { url: `${SITE_BASE_URL}/huong-dan-cas`, lastModified: now, changeFrequency: "weekly", priority: 0.94 },
    { url: `${SITE_BASE_URL}/tong-quan`, lastModified: now, changeFrequency: "daily", priority: 0.92 },
    { url: `${SITE_BASE_URL}/apps-new`, lastModified: now, changeFrequency: "weekly", priority: 0.95 },
    { url: `${SITE_BASE_URL}/ichat`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_BASE_URL}/calculator`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_BASE_URL}/schooli-os`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_BASE_URL}/practice`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE_BASE_URL}/exam-room`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_BASE_URL}/courses`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE_BASE_URL}/teachers`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_BASE_URL}/live-class`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_BASE_URL}/daily-streak`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_BASE_URL}/pdf-studio`, lastModified: now, changeFrequency: "monthly", priority: 0.75 },
    { url: `${SITE_BASE_URL}/camera-studio`, lastModified: now, changeFrequency: "monthly", priority: 0.75 },
    { url: `${SITE_BASE_URL}/media-studio`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_BASE_URL}/edutok`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_BASE_URL}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_BASE_URL}/guide`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];

  const knowledgePages: MetadataRoute.Sitemap = QUANTUM_MESH_NODES.map((node) => ({
    url: `${SITE_BASE_URL}/tri-thuc/${node.id}`,
    lastModified: new Date(node.updatedAt),
    changeFrequency: "weekly",
    priority: node.kind === "topic" ? 0.88 : 0.8,
  }));

  const postPages: MetadataRoute.Sitemap = getAllPosts().map((post) => ({
    url: `${SITE_BASE_URL}/bai-viet/${post.slug}`,
    lastModified: new Date(post.publishedAt),
    changeFrequency: "weekly",
    priority: post.type === "exam" ? 0.9 : 0.82,
  }));

  const sgkBookPages: MetadataRoute.Sitemap = getAllSgkBooks().map((book) => ({
    url: `${SITE_BASE_URL}/giai-sgk/${book.slug}`,
    lastModified: new Date(book.updatedAt),
    changeFrequency: "weekly",
    priority: 0.94,
  }));

  const sgkSubPages: MetadataRoute.Sitemap = getAllSgkSubPaths().map((sub) => ({
    url: `${SITE_BASE_URL}/giai-sgk/${sub.bookSlug}/${sub.slug}`,
    lastModified: new Date(sub.updatedAt),
    changeFrequency: "weekly",
    priority: sub.kind === "theory" ? 0.92 : sub.kind === "item" ? 0.9 : 0.88,
  }));

  const casGuidePages: MetadataRoute.Sitemap = getAllCasGuides().map((guide) => ({
    url: `${SITE_BASE_URL}/huong-dan-cas/${guide.slug}`,
    lastModified: new Date(guide.updatedAt),
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  return [
    ...corePages,
    ...sgkBookPages,
    ...sgkSubPages,
    ...casGuidePages,
    ...postPages,
    ...knowledgePages,
  ];
}
