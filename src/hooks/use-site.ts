import { useSession as useAuthSession } from "@/integrations/auth/auth-client";
import type { SiteData } from "@/lib/types";
import { getRouteApi } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { getAccount, getWishlistIds, toggleWishlistFn } from "@/lib/private.functions";

const root = getRouteApi("__root__");

/** Contact details, branches, categories and services, loaded once for every page. */
export function useSite(): SiteData {
  return root.useLoaderData();
}

export function useSessionUser() {
  const { data: session, isPending } = useAuthSession();
  return { user: session?.user ?? null, isPending };
}

export function useAccount() {
  const { user } = useSessionUser();
  const fetchAccount = useServerFn(getAccount);
  return useQuery({ queryKey: ["account", user?.id], queryFn: () => fetchAccount(), enabled: !!user, staleTime: 60_000, retry: false });
}

export function useWishlist() {
  const { user } = useSessionUser();
  const queryClient = useQueryClient();
  const fetchIds = useServerFn(getWishlistIds);
  const toggleFn = useServerFn(toggleWishlistFn);
  const ids = useQuery({ queryKey: ["wishlist-ids", user?.id], queryFn: () => fetchIds(), enabled: !!user, staleTime: 60_000, retry: false });
  const toggle = useMutation({
    mutationFn: (productId: string) => toggleFn({ data: { productId } }),
    onSuccess: (result) => {
      toast.success(result.saved ? "Saved to your wishlist" : "Removed from your wishlist");
      void queryClient.invalidateQueries({ queryKey: ["wishlist-ids"] });
      void queryClient.invalidateQueries({ queryKey: ["wishlist-products"] });
    },
    onError: () => toast.error("We could not update your wishlist."),
  });
  return { signedIn: !!user, ids: ids.data ?? [], toggle: (id: string) => toggle.mutate(id), pending: toggle.isPending };
}
