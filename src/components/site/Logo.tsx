import mark from "@/assets/dew-mark.png.asset.json";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string | undefined }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <img src={mark.url} alt="" width={40} height={40} className="size-10 shrink-0" />
      <span className="flex flex-col leading-none">
        <span className="text-lg font-extrabold tracking-tight">DEW</span>
        <span className="text-[0.62rem] font-medium tracking-[0.34em] text-muted-foreground">OPTICALS</span>
      </span>
    </span>
  );
}
