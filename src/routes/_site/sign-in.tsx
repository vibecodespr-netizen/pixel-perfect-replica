import { Link, createFileRoute } from "@tanstack/react-router";
import { SignInControls } from "@/components/site/AuthButtons";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { useSessionUser } from "@/hooks/use-site";
import { compact, str } from "@/lib/search";

export const Route = createFileRoute("/_site/sign-in")({
  validateSearch: (s: Record<string, unknown>) => compact({ error: str(s, "error"), error_description: str(s, "error_description", 300), next: str(s, "next", 200) }),
  head: () => ({
    meta: [
      { title: "Sign in | DEW OPTICALS" }, { name: "description", content: "Sign in or create your DEW OPTICALS account to see orders, appointments and your wishlist." },
      { property: "og:title", content: "Sign in | DEW OPTICALS" }, { property: "og:description", content: "Sign in or create your DEW OPTICALS account." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
    ],
  }),
  component: SignIn,
});

function SignIn() {
  const search = Route.useSearch();
  const { user } = useSessionUser();
  const next = search.next?.startsWith("/") && !search.next.startsWith("//") ? search.next : "/account";
  return (
    <div className="container-page grid min-h-[70vh] place-items-center py-16">
      <div className="w-full max-w-md rounded-[2rem] border bg-card p-8 md:p-10">
        <Logo />
        <h1 className="mt-8 text-3xl font-bold">{user ? "You're signed in" : "Welcome to DEW OPTICALS"}</h1>
        {search.error && (
          <div role="alert" className="mt-5 rounded-xl border border-destructive/40 p-4 text-sm">
            <p className="font-semibold">Sign-in did not complete.</p>
            <p className="mt-1 text-muted-foreground">{search.error === "access_denied" ? "Access to this account is limited. Please contact us if you need help." : (search.error_description ?? "Please try again.")}</p>
          </div>
        )}
        {user ? (
          <Button asChild size="lg" className="mt-8 rounded-full px-7"><Link to="/account">Go to my account</Link></Button>
        ) : (
          <>
            <p className="mt-3 text-muted-foreground">Sign in or create an account to follow your orders, manage appointments and save frames. You choose how to sign in on the next screen: email code or Google.</p>
            <div className="mt-8"><SignInControls callbackURL={next} size="lg" /></div>
            <p className="mt-6 text-sm text-muted-foreground">You can also shop and book as a guest — no account needed.</p>
          </>
        )}
      </div>
    </div>
  );
}
