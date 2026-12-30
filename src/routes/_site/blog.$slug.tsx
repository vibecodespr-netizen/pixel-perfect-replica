import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { RouteError } from "@/components/site/Field";
import { AdviceNote } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { getBlogPost } from "@/lib/public.functions";
import { safePublicQuery } from "@/lib/site-fallback";

export const Route = createFileRoute("/_site/blog/$slug")({
  loader: async ({ params }) => {
    const post = await safePublicQuery(() => getBlogPost({ data: { slug: params.slug } }), null);
    if (!post) throw notFound();
    return post;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Blog | DEW OPTICALS" }, { name: "robots", content: "noindex" }] };
    const description = (loaderData.excerpt ?? loaderData.body).slice(0, 155);
    return {
      meta: [
        { title: `${loaderData.title} | DEW OPTICALS` }, { name: "description", content: description },
        { property: "og:title", content: loaderData.title }, { property: "og:description", content: description },
        { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData.cover_image?.startsWith("https://") ? [{ property: "og:image", content: loaderData.cover_image }, { name: "twitter:image", content: loaderData.cover_image }] : []),
      ],
    };
  },
  errorComponent: () => <RouteError />,
  notFoundComponent: () => <RouteError title="We couldn't find that article"><Button asChild className="mt-6"><Link to="/blog">All articles</Link></Button></RouteError>,
  component: Post,
});

/** Renders the article's plain text: "## " starts a heading, "- " a bullet, a blank line a new paragraph. */
function renderBody(body: string): ReactNode[] {
  const out: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) out.push(<ul key={`l${out.length}`} className="my-5 list-disc space-y-2 pl-6">{list.map((item, i) => <li key={i}>{item}</li>)}</ul>);
    list = [];
  };
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith("- ")) { list.push(line.slice(2)); continue; }
    flush();
    if (!line) continue;
    if (line.startsWith("## ")) out.push(<h2 key={out.length} className="mt-10 text-2xl font-bold">{line.slice(3)}</h2>);
    else out.push(<p key={out.length} className="my-5">{line}</p>);
  }
  flush();
  return out;
}

function Post() {
  const post = Route.useLoaderData();
  return (
    <article className="container-page max-w-3xl py-12">
      <Link to="/blog" className="inline-flex items-center gap-1 text-sm font-medium text-secondary"><ArrowLeft className="size-4" /> All articles</Link>
      <h1 className="mt-6 text-4xl font-bold md:text-5xl">{post.title}</h1>
      <p className="mt-4 text-sm text-muted-foreground">{post.author ? `${post.author} · ` : ""}{formatDate(post.published_at)}</p>
      {post.cover_image && <img src={post.cover_image} alt="" fetchPriority="high" className="mt-8 aspect-[16/9] w-full rounded-[2rem] object-cover" />}
      <div className="mt-8 text-lg leading-relaxed">{renderBody(post.body)}</div>
      <div className="mt-10"><AdviceNote /></div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild size="lg" className="rounded-full px-7"><Link to="/book">Book an eye exam</Link></Button>
        <Button asChild size="lg" variant="outline" className="rounded-full px-7"><Link to="/eyewear">Shop eyewear</Link></Button>
      </div>
    </article>
  );
}
