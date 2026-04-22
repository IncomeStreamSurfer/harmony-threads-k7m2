import type { APIRoute } from "astro";
import { anonClient } from "../lib/supabase";

export const prerender = false;

export const GET: APIRoute = async () => {
  const SITE = (import.meta.env.PUBLIC_SITE_URL ?? "https://harmony-threads-k7m2.vercel.app").replace(/\/$/, "");
  const sb = anonClient();

  let pages: any[] = [];
  let articles: any[] = [];

  if (sb) {
    const [pagesRes, articlesRes] = await Promise.all([
      sb.from("pages").select("slug, title, meta_description").not("published_at", "is", null),
      sb.from("content").select("slug, title, excerpt").not("published_at", "is", null).order("published_at", { ascending: false }).limit(30),
    ]);
    pages = pagesRes.data ?? [];
    articles = articlesRes.data ?? [];
  }

  const lines: string[] = [];
  lines.push(`# Harmony Threads`);
  lines.push("");
  lines.push(`> Music-inspired apparel and digital content for fans who wear their passion. Graphic tees, digital books, and more.`);
  lines.push("");
  lines.push("## Key pages");
  lines.push("");
  lines.push(`- [Home](${SITE}/): Music-inspired apparel and digital content for rock music fans.`);
  lines.push(`- [Shop](${SITE}/shop): Browse all products including graphic tees, digital books, and fragrances.`);
  lines.push(`- [Graphic Tees](${SITE}/collections/graphic-tees): Band and music-inspired graphic t-shirts.`);
  lines.push(`- [Digital Downloads](${SITE}/collections/digital): Ebooks and audiobooks for music lovers.`);
  lines.push(`- [Vintage Style](${SITE}/collections/vintage): Clothing with a classic vintage aesthetic.`);
  lines.push(`- [About](${SITE}/about): The story behind Harmony Threads.`);
  lines.push(`- [Contact](${SITE}/contact): Get in touch with the team.`);
  lines.push("");
  lines.push("## Products");
  lines.push("");
  lines.push(`- [The Band Graphic T-Shirt](${SITE}/product/physical-product-the-band-t-shirt): Vintage rock graphic tee, $19.99, available S–XL in green, gray, and red.`);
  lines.push(`- [The History of Rock Music](${SITE}/product/digital-product-the-history-of-rock-music): Comprehensive digital book, $14.99, available as PDF, Audio, and Kindle.`);
  lines.push(`- [Example Perfume](${SITE}/product/example-perfume): Premium cedar and amber fragrance by Acme, $74.99.`);

  if (pages.length > 0) {
    lines.push("");
    lines.push("## Site pages");
    lines.push("");
    for (const p of pages) {
      lines.push(`- [${p.title}](${SITE}/${p.slug === "home" ? "" : p.slug}): ${p.meta_description ?? ""}`);
    }
  }

  if (articles.length > 0) {
    lines.push("");
    lines.push("## Latest articles");
    lines.push("");
    for (const a of articles) {
      lines.push(`- [${a.title}](${SITE}/blog/${a.slug}): ${a.excerpt ?? ""}`);
    }
  }

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
};
