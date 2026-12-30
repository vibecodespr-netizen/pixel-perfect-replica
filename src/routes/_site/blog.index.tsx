import { Link, createFileRoute } from "@tanstack/react-router";
import { RouteError } from "@/components/site/Field";
import { PageHeader } from "@/components/site/SiteShell";
import { formatDate } from "@/lib/format";
import { getBlogPosts } from "@/lib/public.functions";
import { safePublicQuery } from "@/lib/site-fallback";

export const Route = createFileRoute("/_site/blog/")({
  loader: () => safePublicQuery(() => getBlogPosts(), []),
  head: () => ({
    meta: [
      { title: "Eye Health Blog — Advice on Vision, Lenses & Frames | DEW OPTICALS" },
      { name: "description", content: "Plain-language articles on eye examinations, screen strain, lenses and choosing frames, from the DEW OPTICALS team." },
      { property: "og:title", content: "Eye Health Blog | DEW OPTICALS" },
      { property: "og:description", content: "Plain-language articles on eye health, lenses and frames." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: () => <RouteError />,
  notFoundComponent: () => <RouteError title="Page not found" />,
  component: Blog,
});

function Blog() {
  const posts = Route.useLoaderData();
  return (
    <>
      <PageHeader eyebrow="Blog" title="Eye health, explained simply" intro="Practical guidance on caring for your eyes and choosing eyewear." />
      <div className="container-page py-12">
        {posts.length === 0 ? <p className="rounded-2xl border bg-card p-12 text-center text-muted-foreground">Articles are coming soon.</p> : (
          <div className="grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post, i) => (
              <Link key={post.id} to="/blog/$slug" params={{ slug: post.slug }} className="group">
                <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-muted">{post.cover_image && <img src={post.cover_image} alt="" loading={i < 3 ? "eager" : "lazy"} className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />}</div>
                <p className="mt-4 text-sm text-muted-foreground">{formatDate(post.published_at)}</p>
                <h2 className="mt-1 text-xl font-semibold group-hover:text-secondary">{post.title}</h2>
                {post.excerpt && <p className="mt-2 text-muted-foreground">{post.excerpt}</p>}
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
