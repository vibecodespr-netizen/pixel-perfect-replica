export const FACE_SHAPES = [
  { id: "oval", label: "Oval", hint: "Forehead slightly wider than the chin, softly rounded jaw.", path: "M50 6c20 0 32 18 32 44S70 96 50 96 18 76 18 50 30 6 50 6Z" },
  { id: "round", label: "Round", hint: "Width and length are similar, with full cheeks.", path: "M50 10c24 0 40 18 40 40S74 92 50 92 10 72 10 50 26 10 50 10Z" },
  { id: "square", label: "Square", hint: "Broad forehead and a strong, angular jawline.", path: "M18 12h64c2 0 4 2 4 4v48c0 14-12 28-36 28S14 78 14 64V16c0-2 2-4 4-4Z" },
  { id: "heart", label: "Heart", hint: "Wide forehead narrowing to a pointed chin.", path: "M50 8c26 0 40 12 40 30 0 26-22 54-40 56C32 92 10 64 10 38 10 20 24 8 50 8Z" },
  { id: "diamond", label: "Diamond", hint: "Narrow forehead and chin with wide cheekbones.", path: "M50 6c14 0 22 10 28 24 6 12 10 16 10 22s-8 16-14 26c-6 10-14 18-24 18s-18-8-24-18C20 68 12 58 12 52s4-10 10-22C28 16 36 6 50 6Z" },
  { id: "oblong", label: "Oblong", hint: "Longer than it is wide, with a straight cheek line.", path: "M50 4c18 0 26 12 26 28v36c0 16-8 28-26 28S24 84 24 68V32C24 16 32 4 50 4Z" },
] as const;
export type FaceShape = (typeof FACE_SHAPES)[number]["id"];

export const FRAME_SHAPES = ["round", "oval", "rectangle", "square", "cat-eye", "aviator", "wayfarer", "geometric"] as const;
export type FrameShape = (typeof FRAME_SHAPES)[number];

/** Widely used styling guidance: frames usually flatter a face by contrasting with its outline. */
export const FACE_TO_FRAMES: Record<FaceShape, { shapes: FrameShape[]; why: string }> = {
  oval: { shapes: ["rectangle", "square", "wayfarer", "aviator", "cat-eye", "geometric", "round"], why: "balanced proportions suit most frame shapes; wider frames keep that balance" },
  round: { shapes: ["rectangle", "square", "wayfarer", "geometric"], why: "angular frames add definition and make a round face look longer" },
  square: { shapes: ["round", "oval", "aviator", "cat-eye"], why: "curved frames soften a strong jawline and broad forehead" },
  heart: { shapes: ["oval", "round", "aviator", "wayfarer"], why: "frames that are wider at the bottom or softly curved balance a broader forehead" },
  diamond: { shapes: ["oval", "cat-eye", "round", "geometric"], why: "frames with detail on the brow line draw attention to the eyes and soften wide cheekbones" },
  oblong: { shapes: ["square", "aviator", "round", "wayfarer"], why: "deeper frames break up the length of the face" },
};

export const STYLES = [
  { id: "classic", label: "Classic & understated", shapes: ["rectangle", "oval", "round", "wayfarer"] },
  { id: "bold", label: "Bold & expressive", shapes: ["square", "cat-eye", "geometric"] },
  { id: "minimal", label: "Light & minimal", shapes: ["oval", "aviator", "round", "geometric"] },
] as const;
export type StyleId = (typeof STYLES)[number]["id"];

export const USES = [
  { id: "everyday", label: "Everyday prescription wear", category: "eyeglasses" },
  { id: "screens", label: "Long hours on screens", category: "blue-light" },
  { id: "sun", label: "Sun and driving", category: "sunglasses" },
] as const;
export type UseId = (typeof USES)[number]["id"];

export interface FinderAnswers { face: FaceShape; style: StyleId; use: UseId; maxPrice: number | null }
export interface FinderProduct {
  id: string; frame_shape: string | null; frame_material: string | null; face_shapes: string[];
  price_kes: number | null; categorySlug: string | null; inStock: boolean;
}
export interface Recommendation<T> { product: T; score: number; reasons: string[] }

/**
 * Scores each frame against the answers and returns the matches, best first, each with the
 * plain-language reasons it was chosen. Frames above the budget or out of stock are left out.
 */
export function recommendFrames<T extends FinderProduct>(answers: FinderAnswers, products: T[]): Recommendation<T>[] {
  const face = FACE_TO_FRAMES[answers.face];
  const style = STYLES.find((s) => s.id === answers.style);
  const use = USES.find((u) => u.id === answers.use);
  const out: Recommendation<T>[] = [];
  for (const product of products) {
    if (!product.inStock) continue;
    if (answers.maxPrice !== null && product.price_kes !== null && product.price_kes > answers.maxPrice) continue;
    let score = 0;
    let fitsFace = false;
    const reasons: string[] = [];
    const shape = product.frame_shape;
    if (shape && (face.shapes as string[]).includes(shape)) {
      score += 3;
      fitsFace = true;
      reasons.push(`${cap(shape)} frames suit ${answers.face} faces: ${face.why}.`);
    }
    if (product.face_shapes.includes(answers.face)) {
      score += 2;
      fitsFace = true;
      reasons.push(`Our team marked this frame as a good fit for ${answers.face} faces.`);
    }
    if (shape && style && (style.shapes as readonly string[]).includes(shape)) {
      score += 1.5;
      reasons.push(`Its ${shape} shape matches a ${style.label.toLowerCase()} look.`);
    }
    if (answers.style === "minimal" && product.frame_material && /metal|titanium|steel/i.test(product.frame_material)) {
      score += 1;
      reasons.push(`${cap(product.frame_material)} keeps the frame thin and light.`);
    }
    if (use && product.categorySlug === use.category) {
      score += 1.5;
      reasons.push(`It is in our range for ${use.label.toLowerCase()}.`);
    }
    if (answers.maxPrice !== null && product.price_kes !== null) reasons.push("It is within your budget.");
    if (fitsFace) out.push({ product, score, reasons });
  }
  return out.sort((a, b) => b.score - a.score);
}
function cap(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
