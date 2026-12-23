import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_BASE_URL } from "../../../lib/quantumMesh";
import {
  getAllPosts,
  getPostBySlug,
  getRelatedPosts,
  publicAssetExists,
} from "../../../lib/posts";
import PostDetailClient from "./PostDetailClient";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) {
    return {
      title: "Không tìm thấy bài viết | Điểm 10⁺ Online",
    };
  }

  const canonical = `${SITE_BASE_URL}/bai-viet/${post.slug}`;
  const ogImg =
    post.coverImage && publicAssetExists(post.coverImage)
      ? `${SITE_BASE_URL}${post.coverImage}`
      : `${SITE_BASE_URL}/api/pwa-icon?size=512`;

  return {
    title: `${post.title} | Điểm 10⁺ Online`,
    description: post.sapo,
    keywords: post.tags,
    authors: [{ name: post.author }],
    alternates: { canonical },
    openGraph: {
      title: post.title,
      description: post.sapo,
      url: canonical,
      siteName: "Điểm 10⁺ Online",
      locale: "vi_VN",
      type: "article",
      publishedTime: post.publishedAt,
      authors: [post.author],
      images: [{ url: ogImg, width: 512, height: 512, alt: post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.sapo,
      images: [ogImg],
    },
  };
}

export default async function PostDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const related = getRelatedPosts(post.slug, 4);
  const latest = getAllPosts().slice(0, 5);
  const hasStaticPdf = publicAssetExists(post.pdfUrl);
  const availableImages = (post.examImages ?? []).filter((img) =>
    publicAssetExists(img.src)
  );

  const articleJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.sapo,
    datePublished: post.publishedAt,
    author: {
      "@type": "Person",
      name: post.author,
    },
    publisher: {
      "@type": "Organization",
      name: "Điểm 10+ Online",
      url: SITE_BASE_URL,
    },
    inLanguage: "vi-VN",
    mainEntityOfPage: `${SITE_BASE_URL}/bai-viet/${post.slug}`,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: articleJsonLd }}
      />
      <PostDetailClient
        post={post}
        related={related}
        latest={latest}
        hasStaticPdf={hasStaticPdf}
        availableImages={availableImages}
      />
    </>
  );
}
