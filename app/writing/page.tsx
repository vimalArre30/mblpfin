import type { Metadata } from "next";
import { getAllPosts, type PostMeta } from "@/lib/blog";
import { BRAND } from "@/lib/constants";
import { WATCH_INNER_HTML } from "@/components/site/generated/writing";

// Header + footer come from SiteChrome (new public-site design).

const TITLE = "Writing: money guides, essays and videos by Vimal | MBL PFin";
const DESCRIPTION = "Practical guides on tracking money in India, plus longer essays from the founder on time, money and decisions that compound.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  metadataBase: new URL(BRAND.url),
  alternates: {
    canonical: `${BRAND.url}/writing`,
    types: { "application/rss+xml": `${BRAND.url}/feed.xml` },
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: `${BRAND.url}/writing`,
    siteName: BRAND.name,
    type: "website",
    images: [{ url: `${BRAND.url}/images/og-image.jpg`, width: 1200, height: 630, alt: "MBL PFin Writing" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [`${BRAND.url}/images/og-image.jpg`] },
  robots: { index: true, follow: true },
};

function minutes(readTime: string): string {
  const m = readTime.match(/\d+/);
  return m ? `${m[0]} min` : readTime;
}

function PostCard({ post, kind }: { post: PostMeta; kind: string }) {
  return (
    <a href={`/writing/${post.slug}`}>
      <span className="m">{kind}, {minutes(post.readTime)}</span>
      <h3>{post.title}</h3>
      <p>{post.excerpt}</p>
    </a>
  );
}

/**
 * Writing index in the new site design. Posts come from content/blog, so a new
 * markdown file shows up here without touching this page: Personal Finance
 * posts are listed as money guides, everything else as essays.
 */
export default function WritingPage() {
  const posts = getAllPosts();
  const guides = posts.filter((p) => p.category === "Personal Finance");
  const essays = posts.filter((p) => p.category !== "Personal Finance");

  return (
    <section className="page active" data-route="writing">
      <div className="scr-s phero">
        <div className="wrap">
          <span className="kicker">Writing</span>
          <h1>Read your way to a better month.</h1>
          <p className="lede">{DESCRIPTION}</p>
        </div>
      </div>
      <section className="scr-s sec white top">
        <div className="wrap">
          <h2 className="sh6">Money guides</h2>
          <div className="gl">
            {guides.map((p) => (
              <PostCard key={p.slug} post={p} kind="Guide" />
            ))}
          </div>
        </div>
      </section>
      <section className="scr-s sec">
        <div className="wrap">
          <h2 className="sh6">Essays by Vimal</h2>
          <div className="gl">
            {essays.map((p) => (
              <PostCard key={p.slug} post={p} kind="Essay" />
            ))}
          </div>
        </div>
      </section>
      {/* Vimal card + YouTube videos, from the approved prototype */}
      <section className="scr-s sec blue" aria-labelledby="h-watch" dangerouslySetInnerHTML={{ __html: WATCH_INNER_HTML }} />
    </section>
  );
}
