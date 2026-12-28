export interface LensType {
  id: string; name: string; kind: "design" | "feature"; summary: string; bestFor: string; consider: string;
  needs: string[];
}
export const NEEDS = [
  { id: "distance", label: "I struggle to see far away (or only up close)" },
  { id: "over40", label: "I'm over 40 and reading is getting harder" },
  { id: "screens", label: "I spend most of the day on screens" },
  { id: "driving", label: "I drive a lot, especially at night" },
  { id: "outdoors", label: "I move between indoors and bright sun" },
  { id: "strong", label: "My prescription is strong and lenses look thick" },
  { id: "sun", label: "I want prescription sunglasses" },
] as const;

export const LENSES: LensType[] = [
  { id: "single", name: "Single vision", kind: "design", summary: "One prescription across the whole lens, for distance or for reading.", bestFor: "Short- or long-sightedness and astigmatism at any age.", consider: "Corrects one distance only; over-40s may need a second pair or progressives.", needs: ["distance"] },
  { id: "progressive", name: "Progressive (varifocal)", kind: "design", summary: "Distance, computer and reading zones in one lens, with no visible line.", bestFor: "People over 40 who need help at more than one distance.", consider: "Takes a few days to get used to; frame height and fitting measurements matter.", needs: ["over40"] },
  { id: "bifocal", name: "Bifocal", kind: "design", summary: "Two zones, distance on top and reading below, separated by a visible line.", bestFor: "Wearers who prefer a wide, clearly defined reading area.", consider: "No intermediate (computer) zone and the line is visible.", needs: ["over40"] },
  { id: "ar", name: "Anti-reflective coating", kind: "feature", summary: "Cuts reflections from screens, headlights and overhead lighting.", bestFor: "Night driving, screen work and clearer-looking lenses in photos.", consider: "Shows smudges more easily, so clean with a microfibre cloth.", needs: ["driving", "screens"] },
  { id: "blue", name: "Blue-light filter", kind: "feature", summary: "Filters part of the blue-violet light from screens and LED lighting.", bestFor: "A comfort option for long screen days and evening device use.", consider: "A comfort choice, not a treatment; good screen habits matter more.", needs: ["screens"] },
  { id: "photochromic", name: "Photochromic (light-adaptive)", kind: "feature", summary: "Clear indoors and darkens automatically in sunlight.", bestFor: "Moving between indoors and outdoors without swapping glasses.", consider: "Darkens less inside a car, because windscreens block the UV that triggers it.", needs: ["outdoors"] },
  { id: "highindex", name: "High-index (thin) lenses", kind: "feature", summary: "A denser material that makes strong prescriptions thinner and lighter.", bestFor: "Stronger prescriptions and rimless or thin metal frames.", consider: "Costs more than standard lenses; an anti-reflective coating is recommended.", needs: ["strong"] },
  { id: "polarised", name: "Polarised sun lenses", kind: "feature", summary: "Tinted lenses that block glare reflected from roads, water and cars.", bestFor: "Daytime driving and time outdoors; available in your prescription.", consider: "Can make some phone and dashboard screens harder to read.", needs: ["sun", "driving"] },
];

const WHY: Record<string, string> = {
  distance: "you need clear vision at one main distance", over40: "reading has become harder, which usually means you need more than one focus",
  screens: "you spend long hours on screens", driving: "you drive often, where glare and reflections matter", outdoors: "you move between indoors and bright sun",
  strong: "your prescription is strong", sun: "you want sun protection with your prescription",
};

/** Lenses worth discussing for the chosen needs, each with the reason it was suggested. */
export function suggestLenses(needs: string[]): { lens: LensType; reasons: string[] }[] {
  return LENSES.map((lens) => ({ lens, reasons: lens.needs.filter((n) => needs.includes(n)).map((n) => WHY[n] ?? n) }))
    .filter((s) => s.reasons.length > 0)
    .sort((a, b) => (a.lens.kind === b.lens.kind ? b.reasons.length - a.reasons.length : a.lens.kind === "design" ? -1 : 1));
}
