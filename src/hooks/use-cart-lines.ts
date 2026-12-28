import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useCart } from "@/lib/cart";
import { getCartLines } from "@/lib/public.functions";

/** Cart items joined with their current name, price and stock from the shop. */
export function useCartLines() {
  const items = useCart();
  const fetchLines = useServerFn(getCartLines);
  const ids = items.map((i) => i.variant_id).sort();
  const query = useQuery({ queryKey: ["cart-lines", ids], queryFn: () => fetchLines({ data: { ids } }), enabled: ids.length > 0, staleTime: 30_000 });
  const lines = items.flatMap((item) => {
    const line = query.data?.find((l) => l.variant_id === item.variant_id);
    return line ? [{ ...line, quantity: item.quantity }] : [];
  });
  const missing = query.data ? items.filter((i) => !query.data.some((l) => l.variant_id === i.variant_id)) : [];
  const subtotal = lines.reduce((s, l) => s + (l.unit_price ?? 0) * l.quantity, 0);
  return { items, lines, missing, subtotal, isLoading: ids.length > 0 && query.isLoading, isError: query.isError };
}
