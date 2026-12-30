import { ManageAccountButton, SignInButton, SignOutButton, SignUpButton } from "@/integrations/auth/auth-client";
import { Link, useRouter } from "@tanstack/react-router";
import { LogOut, Settings, User } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAccount, useSessionUser } from "@/hooks/use-site";

export function SignInControls({ callbackURL = "/account", size = "default" }: { callbackURL?: string | undefined; size?: "default" | "lg" | undefined }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const done = () => { void router.invalidate(); };
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <SignInButton callbackURL={callbackURL} errorCallbackURL="/sign-in" locale="en" onSignedIn={done} onError={(e) => setError(e.message)}>
          <Button size={size}>Sign in</Button>
        </SignInButton>
        <SignUpButton callbackURL={callbackURL} errorCallbackURL="/sign-in" locale="en" onSignedIn={done} onError={(e) => setError(e.message)}>
          <Button size={size} variant="outline">Create account</Button>
        </SignUpButton>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    </div>
  );
}

export function AccountMenu() {
  const router = useRouter();
  const { user } = useSessionUser();
  const account = useAccount();
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <SignInButton callbackURL="/account" errorCallbackURL="/sign-in" locale="en" onSignedIn={() => { void router.invalidate(); }}>
        <Button variant="ghost" size="icon" aria-label="Sign in"><User className="size-5" /></Button>
      </SignInButton>
    );
  }
  const label = user.name ?? user.email ?? "Your account";
  let avatar: ReactNode = <User className="size-5" />;
  if (user.image) avatar = <img src={user.image} alt="" className="size-7 rounded-full object-cover" />;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Account menu for ${label}`}>{avatar}</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="truncate">
          {label}
          {user.name && user.email && <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link to="/account">My account & orders</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link to="/wishlist">Wishlist</Link></DropdownMenuItem>
        {account.data?.me.isStaff && <DropdownMenuItem asChild><Link to="/admin">Admin area</Link></DropdownMenuItem>}
        <DropdownMenuSeparator />
        <ManageAccountButton locale="en" onError={(e) => setError(e.message)}>
          <button type="button" className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"><Settings className="size-4" /> Manage sign-in details</button>
        </ManageAccountButton>
        <SignOutButton callbackURL="/" onSignedOut={() => { void router.invalidate(); }} onError={(e) => setError(e.message)}>
          <button type="button" className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"><LogOut className="size-4" /> Sign out</button>
        </SignOutButton>
        {error && <p role="alert" className="px-2 py-1.5 text-xs text-destructive">{error}</p>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
