import { Link, createFileRoute } from "@tanstack/react-router";
import { Camera, CameraOff, ImageUp, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent } from "react";
import { RouteError } from "@/components/site/Field";
import { FrameArt } from "@/components/site/FrameArt";
import { SampleBadge } from "@/components/site/ProductCard";
import { PageHeader } from "@/components/site/SiteShell";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { formatKES } from "@/lib/format";
import { getProducts } from "@/lib/public.functions";
import { compact, str } from "@/lib/search";
import { safePublicQuery } from "@/lib/site-fallback";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_site/try-on")({
  validateSearch: (s: Record<string, unknown>) => compact({ frame: str(s, "frame") }),
  loader: () => safePublicQuery(() => getProducts({ data: { pageSize: 200 } }), { products: [], total: 0, page: 1, pageSize: 200 }),
  head: () => ({
    meta: [
      { title: "Virtual Try-On — See Frames on Your Face | DEW OPTICALS" },
      { name: "description", content: "Use your camera or a photo to preview DEW OPTICALS frames on your face. Your image never leaves your device." },
      { property: "og:title", content: "Virtual Try-On | DEW OPTICALS" },
      { property: "og:description", content: "Preview frames on your face with your camera or a photo." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: () => <RouteError />,
  notFoundComponent: () => <RouteError title="Page not found" />,
  component: TryOn,
});

const START = { x: 50, y: 42, size: 52, tilt: 0 };

function TryOn() {
  const { products } = Route.useLoaderData();
  const search = Route.useSearch();
  const frames = products.filter((p) => p.frame_shape);
  const [productId, setProductId] = useState(frames.find((p) => p.slug === search.frame)?.id ?? frames[0]?.id ?? null);
  const product = frames.find((p) => p.id === productId) ?? null;
  const [variantId, setVariantId] = useState<string | null>(null);
  const variant = product?.variants.find((v) => v.id === variantId) ?? product?.variants[0] ?? null;

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const [mode, setMode] = useState<"idle" | "camera" | "photo">("idle");
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pos, setPos] = useState(START);

  const stopCamera = () => { streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null; };
  useEffect(() => () => { stopCamera(); }, []);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);

  const startCamera = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 1280 } }, audio: false });
      streamRef.current = stream;
      setMode("camera");
      requestAnimationFrame(() => { if (videoRef.current) { videoRef.current.srcObject = stream; void videoRef.current.play().catch(() => undefined); } });
    } catch {
      setError("We could not open your camera. Allow camera access in your browser, or upload a photo instead.");
    }
  };
  const onPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Choose an image file."); return; }
    stopCamera();
    setError(null);
    setPhoto(URL.createObjectURL(file));
    setMode("photo");
  };
  const reset = () => { stopCamera(); setMode("idle"); setPhoto(null); setPos(START); };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current?.getBoundingClientRect();
    if (!stage) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { dx: ((e.clientX - stage.left) / stage.width) * 100 - pos.x, dy: ((e.clientY - stage.top) / stage.height) * 100 - pos.y };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current?.getBoundingClientRect();
    if (!stage || !drag.current) return;
    const x = ((e.clientX - stage.left) / stage.width) * 100 - drag.current.dx;
    const y = ((e.clientY - stage.top) / stage.height) * 100 - drag.current.dy;
    setPos((p) => ({ ...p, x: Math.min(95, Math.max(5, x)), y: Math.min(95, Math.max(5, y)) }));
  };

  return (
    <>
      <PageHeader eyebrow="Virtual try-on" title="See the frame on your face" intro="Open your camera or upload a photo, then drag the frame onto your eyes and adjust the size." />
      <div className="container-page grid gap-10 py-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <div>
          <div ref={stageRef} className="dark relative aspect-[3/4] touch-none overflow-hidden rounded-[2rem] bg-background text-foreground">
            {mode === "camera" && <video ref={videoRef} playsInline muted className="size-full -scale-x-100 object-cover" />}
            {mode === "photo" && photo && <img src={photo} alt="Your uploaded photo" className="size-full object-cover" />}
            {mode === "idle" && (
              <div className="grid size-full place-items-center p-8 text-center">
                <div>
                  <Camera className="mx-auto size-10 text-primary" />
                  <p className="mt-4 text-sm text-muted-foreground">Your camera image and photos stay on your device. Nothing is uploaded or saved.</p>
                  <div className="mt-6 flex flex-col gap-3">
                    <Button onClick={() => void startCamera()}><Camera className="size-4" /> Use my camera</Button>
                    <Button asChild variant="outline"><label className="cursor-pointer"><ImageUp className="size-4" /> Upload a photo<input type="file" accept="image/*" className="sr-only" onChange={onPhoto} /></label></Button>
                  </div>
                </div>
              </div>
            )}
            {mode !== "idle" && product && (
              <div
                role="img" aria-label={`${product.name} overlay. Drag to move.`}
                onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
                className="absolute cursor-grab active:cursor-grabbing"
                style={{ left: `${pos.x}%`, top: `${pos.y}%`, width: `${pos.size}%`, transform: `translate(-50%, -50%) rotate(${pos.tilt}deg)` }}
              >
                <FrameArt shape={product.frame_shape} color={variant?.color_hex ?? "#16181D"} material={product.frame_material} tint={product.category?.slug === "sunglasses"} className="w-full drop-shadow-md" />
              </div>
            )}
          </div>
          {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
          {mode !== "idle" && (
            <div className="mt-5 space-y-5 rounded-2xl border bg-card p-5">
              <div><Label htmlFor="size">Frame size</Label><Slider id="size" className="mt-3" min={25} max={90} step={1} value={[pos.size]} onValueChange={([v]) => setPos((p) => ({ ...p, size: v ?? p.size }))} aria-label="Frame size" /></div>
              <div><Label htmlFor="tilt">Tilt</Label><Slider id="tilt" className="mt-3" min={-20} max={20} step={1} value={[pos.tilt]} onValueChange={([v]) => setPos((p) => ({ ...p, tilt: v ?? p.tilt }))} aria-label="Frame tilt" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label htmlFor="pos-x">Left / right</Label><Slider id="pos-x" className="mt-3" min={5} max={95} value={[pos.x]} onValueChange={([v]) => setPos((p) => ({ ...p, x: v ?? p.x }))} aria-label="Move frame left or right" /></div>
                <div><Label htmlFor="pos-y">Up / down</Label><Slider id="pos-y" className="mt-3" min={5} max={95} value={[pos.y]} onValueChange={([v]) => setPos((p) => ({ ...p, y: v ?? p.y }))} aria-label="Move frame up or down" /></div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => setPos(START)}><RotateCcw className="size-4" /> Re-centre</Button>
                <Button variant="outline" size="sm" onClick={reset}><CameraOff className="size-4" /> Stop</Button>
              </div>
            </div>
          )}
        </div>

        <div>
          {product ? (
            <div className="rounded-2xl border bg-card p-6">
              <p className="eyebrow">Now trying</p>
              <h2 className="mt-1 text-2xl font-bold">{product.name} {product.is_sample && <SampleBadge className="ml-2 align-middle" />}</h2>
              <p className="mt-1 font-medium">{formatKES(product.price_kes)}</p>
              {product.variants.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label="Colour">
                  {product.variants.map((v) => (
                    <button key={v.id} type="button" role="radio" aria-checked={variant?.id === v.id} aria-label={v.color_name} onClick={() => setVariantId(v.id)} className={cn("grid size-10 place-items-center rounded-full border-2", variant?.id === v.id ? "border-secondary" : "border-transparent")}>
                      <span className="size-7 rounded-full border border-foreground/20" style={{ backgroundColor: v.color_hex }} />
                    </button>
                  ))}
                </div>
              )}
              <Button asChild className="mt-5 rounded-full px-6"><Link to="/eyewear/$slug" params={{ slug: product.slug }}>View this frame</Link></Button>
            </div>
          ) : <p className="rounded-2xl border bg-card p-6 text-muted-foreground">Frames will appear here once they are added to the shop.</p>}

          <h2 className="mt-8 text-lg font-semibold">Choose a frame</h2>
          <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {frames.map((p) => (
              <li key={p.id}>
                <button type="button" aria-pressed={p.id === productId} onClick={() => { setProductId(p.id); setVariantId(null); }} className={cn("block w-full overflow-hidden rounded-xl border-2 bg-muted text-left", p.id === productId ? "border-secondary" : "border-transparent")}>
                  <span className="block aspect-square">{p.images[0] && <img src={p.images[0]} alt="" loading="lazy" className="size-full object-cover" />}</span>
                  <span className="block truncate bg-card px-2 py-1.5 text-xs font-medium">{p.name}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted-foreground">The preview shows the shape and colour of each frame as an outline so you can judge proportion. Visit a branch to check the real fit and comfort.</p>
        </div>
      </div>
    </>
  );
}
