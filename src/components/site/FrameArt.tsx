// Draws a front-on frame outline for the virtual try-on, from a product's shape, material and colour.
const LENS: Record<string, string> = {
  round: "M50 8a32 32 0 1 1 0 64a32 32 0 1 1 0-64Z",
  oval: "M50 14c21 0 37 12 37 26S71 66 50 66 13 54 13 40s16-26 37-26Z",
  rectangle: "M22 16h58a9 9 0 0 1 9 9v28a11 11 0 0 1-11 11H24a11 11 0 0 1-11-11V25a9 9 0 0 1 9-9Z",
  square: "M26 10h50a11 11 0 0 1 11 11v36a13 13 0 0 1-13 13H28a13 13 0 0 1-13-13V21a11 11 0 0 1 11-11Z",
  "cat-eye": "M8 14c18 2 44 2 72 6 8 2 10 10 8 22-3 16-16 26-36 26S18 58 15 42C13 32 10 22 8 14Z",
  aviator: "M22 14h56c8 0 12 5 11 14-2 24-16 42-37 42S16 54 13 30c-1-10 2-16 9-16Z",
  wayfarer: "M14 14h72a6 6 0 0 1 6 7l-5 30c-2 10-9 16-20 16H35c-11 0-18-6-20-16L9 21a6 6 0 0 1 5-7Z",
  geometric: "M32 10h36l22 22-10 30-30 10-30-10L10 32Z",
};

export function FrameArt({ shape, color, material, tint, className }: { shape: string | null; color: string; material: string | null; tint: boolean; className?: string | undefined }) {
  const path = LENS[shape ?? ""] ?? LENS["rectangle"];
  const metal = /metal|titanium|steel/i.test(material ?? "");
  const width = metal ? 2.6 : 5.5;
  const lensFill = tint ? "rgba(20,28,36,0.72)" : "rgba(190,225,245,0.14)";
  return (
    <svg viewBox="0 0 240 84" className={className} aria-hidden>
      <g fill={lensFill} stroke={color} strokeWidth={width} strokeLinejoin="round">
        <path d={path} transform="translate(6 2)" />
        <path d={path} transform="translate(234 2) scale(-1 1)" />
      </g>
      <path d="M104 30c6-8 26-8 32 0" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
      <path d="M18 26 2 22M222 26l16-4" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
    </svg>
  );
}
