import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getAvailability } from "@/lib/public.functions";
import { MAX_DAYS_AHEAD, nairobiDate } from "@/lib/slots";
import { cn } from "@/lib/utils";

const WEEK = 7;
function label(date: string) {
  const d = new Date(`${date}T12:00:00+03:00`);
  return {
    weekday: new Intl.DateTimeFormat("en-KE", { timeZone: "Africa/Nairobi", weekday: "short" }).format(d),
    day: new Intl.DateTimeFormat("en-KE", { timeZone: "Africa/Nairobi", day: "numeric", month: "short" }).format(d),
  };
}
function time12(time: string) {
  const [h = "0", m = "00"] = time.split(":");
  const hour = Number(h);
  return `${hour % 12 === 0 ? 12 : hour % 12}:${m} ${hour < 12 ? "am" : "pm"}`;
}

export function SlotPicker({ branchId, serviceId, excludeRef, date, time, onChange }: {
  branchId: string; serviceId: string; excludeRef?: string | undefined; date: string | null; time: string | null;
  onChange: (date: string, time: string | null) => void;
}) {
  const [offset, setOffset] = useState(0);
  const fetchSlots = useServerFn(getAvailability);
  const now = new Date();
  const days = Array.from({ length: WEEK }, (_, i) => nairobiDate(now, offset + i));
  const slots = useQuery({
    queryKey: ["slots", branchId, serviceId, date, excludeRef],
    queryFn: () => fetchSlots({ data: { branchId, serviceId, date: date ?? "", ...(excludeRef ? { excludeRef } : {}) } }),
    enabled: !!date && !!branchId && !!serviceId, staleTime: 15_000,
  });
  return (
    <div>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="icon" aria-label="Earlier dates" disabled={offset === 0} onClick={() => setOffset((o) => Math.max(0, o - WEEK))}><ChevronLeft className="size-4" /></Button>
        <div role="radiogroup" aria-label="Date" className="grid flex-1 grid-cols-4 gap-2 sm:grid-cols-7">
          {days.map((d) => {
            const l = label(d);
            return (
              <button key={d} type="button" role="radio" aria-checked={date === d} onClick={() => onChange(d, null)}
                className={cn("rounded-xl border px-1 py-2.5 text-center transition-colors", date === d ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-secondary")}>
                <span className="block text-xs opacity-80">{l.weekday}</span><span className="block text-sm font-semibold">{l.day}</span>
              </button>
            );
          })}
        </div>
        <Button type="button" variant="outline" size="icon" aria-label="Later dates" disabled={offset + WEEK > MAX_DAYS_AHEAD} onClick={() => setOffset((o) => o + WEEK)}><ChevronRight className="size-4" /></Button>
      </div>
      <div className="mt-5 min-h-24" aria-live="polite">
        {!date ? <p className="text-sm text-muted-foreground">Choose a date to see available times.</p>
          : slots.isLoading ? <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="h-11 rounded-xl" />)}</div>
          : slots.isError ? <p role="alert" className="text-sm text-destructive">We could not load times. Please try again.</p>
          : (slots.data ?? []).length === 0 ? <p className="rounded-xl border bg-card p-4 text-sm">No times are available on this day. Please choose another date.</p>
          : (
            <div role="radiogroup" aria-label="Time" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {(slots.data ?? []).map((t) => (
                <button key={t} type="button" role="radio" aria-checked={time === t} onClick={() => onChange(date, t)}
                  className={cn("h-11 rounded-xl border text-sm font-medium transition-colors", time === t ? "border-secondary bg-secondary text-secondary-foreground" : "bg-card hover:border-secondary")}>
                  {time12(t)}
                </button>
              ))}
            </div>
          )}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Times are in East Africa Time (Nairobi).</p>
    </div>
  );
}
