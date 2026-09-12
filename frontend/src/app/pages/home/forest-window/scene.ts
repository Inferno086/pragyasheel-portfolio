/**
 * ============================================================================
 * THE VIEW — procedural geometry for the forest outside the window
 * ============================================================================
 * Everything the scene draws is generated here, once, at module load, and
 * handed to the component as plain data. Nothing in this file touches the DOM.
 *
 * Why generate it rather than draw it by hand:
 *   - a wood is thousands of small similar-but-different shapes, which is
 *     exactly what a computer is good at and a person is not;
 *   - the randomness is seeded, so the scene is identical on every load and
 *     on every machine. It looks organic without actually being unpredictable.
 *
 * What makes it read as a photograph rather than as an illustration, in the
 * order the decisions matter:
 *
 *   1. DENSITY. A real wood is mostly foliage. Sky appears as scattered
 *      bright holes punched through a canopy, never as a band across the top.
 *   2. DEPTH. Six separate distances, each one paler, cooler, softer and
 *      less detailed than the one in front of it.
 *   3. VOLUME. Every mass is drawn twice — a shadow underside offset down and
 *      right, then the lit surface on top. Flat fills are what make drawn
 *      foliage look drawn.
 *   4. BACKLIGHT. The sun is low and behind the trees, so the leaves it is
 *      shining through are yellow, not green.
 *   5. WIND, obeying distance: far things are still, near things move most.
 * ============================================================================
 */

/** The scene's own coordinate space. Cropped to fill, never letterboxed. */
export const VIEW_W = 1000;
export const VIEW_H = 800;

/** Where the ground begins. Low, because the canopy is the subject. */
const HORIZON = 545;

const RAD = Math.PI / 180;

/* ----------------------------------------------------------------- shapes */

export interface Leaf {
  d: string;
  vein: string | null;
  transform: string;
  fill: string;
  opacity: number;
}

/** One branchlet: its own stem, its own leaves, hung off the main branch. */
export interface Twig {
  place: string;
  stem: string;
  width: number;
  color: string;
  leaves: Leaf[];
}

/** A branch at the window, plus the wind data that moves the whole thing. */
export interface Spray {
  /** Placement of the branch within the scene. */
  place: string;
  /** The point the branch pivots around, as a CSS transform-origin. */
  pivot: string;
  /** Class list carrying the sway amplitude bucket. */
  swayClass: string;
  swayDur: string;
  swayDelay: string;
  /** A second, faster, smaller movement for the leaves out at the tips. */
  flutterClass: string;
  flutterDur: string;
  flutterDelay: string;
  twigs: Twig[];
}

export interface Flower {
  transform: string;
  petals: string;
  petalFill: string;
  coreFill: string;
  coreR: number;
  opacity: number;
}

export interface Drop {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  hx: number;
  hy: number;
  hrx: number;
  hry: number;
  shimmer: boolean;
  delay: string;
}

/** A bush under the window: a body, a fringe of leaves, and what has
    collected on it overnight. All of it moves together. */
export interface Clump {
  shadow: string;
  shadowFill: string;
  mass: string;
  massFill: string;
  massOpacity: number;
  pivot: string;
  swayClass: string;
  swayDur: string;
  swayDelay: string;
  leaves: Leaf[];
  flowers: Flower[];
  drops: Drop[];
}

export interface Mote {
  cx: number;
  cy: number;
  r: number;
  opacity: number;
  driftClass: string;
  dur: string;
  delay: string;
}

export interface Shape {
  d: string;
  fill: string;
  opacity: number;
  /** Only set where a shape is placed rather than drawn in scene space. */
  transform?: string;
}

export interface Ray {
  d: string;
  dur: string;
  delay: string;
}

export interface Mist {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  opacity: number;
}

export interface SkyHole {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  opacity: number;
}

/** Grass, split into bands so the blades do not all lean at once. */
export interface BladeBand {
  blades: Shape[];
  swayClass: string;
  swayDur: string;
  swayDelay: string;
  pivot: string;
}

export interface Scene {
  backdrop: Shape[];
  skyHoles: SkyHole[];
  monastery: Shape[];
  farTrunks: Shape[];
  mistBands: Mist[];
  midTrunks: Shape[];
  midCanopy: Shape[];
  canopyDetail: Shape[];
  understory: Shape[];
  floor: Shape[];
  fallen: Shape[];
  clumps: Clump[];
  bands: BladeBand[];
  flowers: Flower[];
  drops: Drop[];
  rays: Ray[];
  near: Spray[];
  motes: Mote[];
}

/* ---------------------------------------------------------------- helpers */

/**
 * mulberry32. A small deterministic generator: same seed, same forest, every
 * time — including on a server render, where a different scene on the client
 * would show up as a flicker the moment the page hydrated.
 */
function seeded(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** One decimal is plenty at this scale, and it halves the size of the markup. */
const n = (value: number) => Math.round(value * 10) / 10;

const between = (rand: () => number, lo: number, hi: number) =>
  lo + rand() * (hi - lo);

const pick = <T>(rand: () => number, list: readonly T[]): T =>
  list[Math.floor(rand() * list.length)];

/**
 * A closed, irregular, smooth outline — foliage masses, bush bodies, the
 * shape of the ground. Points are scattered around an ellipse and then joined
 * through their midpoints, which is what keeps the curve smooth where a
 * polygon would show corners.
 */
function blob(
  rand: () => number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  points: number,
  jitter = 0.26,
): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const k = 1 + (rand() - 0.5) * 2 * jitter;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }

  const mid = (a: [number, number], b: [number, number]): [number, number] => [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
  ];

  const start = mid(pts[0], pts[1]);
  let d = `M${n(start[0])} ${n(start[1])}`;
  for (let i = 1; i <= points; i++) {
    const cur = pts[i % points];
    const nxt = pts[(i + 1) % points];
    const m = mid(cur, nxt);
    d += `Q${n(cur[0])} ${n(cur[1])} ${n(m[0])} ${n(m[1])}`;
  }
  return `${d}Z`;
}

/**
 * A single leaf, lying along +x from the origin: pointed at the stem, widest
 * just past halfway, pointed again at the tip, with the tip pulled off-axis
 * so no two leaves read as the same stamp.
 */
function leafPath(len: number, wide: number, tip: number): string {
  return (
    `M0 0C${n(len * 0.18)} ${n(-wide)} ${n(len * 0.62)} ${n(-wide * 0.9)} ${n(len)} ${n(tip)}` +
    `C${n(len * 0.62)} ${n(wide * 0.82)} ${n(len * 0.18)} ${n(wide)} 0 0Z`
  );
}

/**
 * The midrib. Hairline, a shade lighter than the leaf — it is what stops a
 * leaf reading as a flat green blob at close range. Only the near leaves get
 * one; at any distance it is below the resolution of the eye.
 */
function leafVein(len: number, tip: number): string {
  return `M${n(len * 0.08)} 0Q${n(len * 0.55)} ${n(tip * 0.3)} ${n(len * 0.9)} ${n(tip * 0.82)}`;
}

/* ----------------------------------------------------------------- colour */

/** Deep distance. Cold and pale — nearly the colour of the mist it is in. */
const HAZE = ['#9db3a9', '#91a9a1', '#a7bbaf', '#88a09a'] as const;

/** The wood behind the wood. */
const FAR = ['#6d8c74', '#78967e', '#628069', '#739178'] as const;

/** The body of the wood, a few dozen metres out. */
const MID = ['#3f6b33', '#48783a', '#355c2c', '#548a44', '#2e5127'] as const;

/**
 * Near foliage. Almost black, because it is between the eye and the light:
 * anything this close to a window on a bright morning is a silhouette, and
 * painting it mid-green is the single fastest way to make a drawn wood look
 * drawn.
 */
const DARK = ['#162c13', '#1b3517', '#12260f', '#213f1b', '#182f14'] as const;

/**
 * The same leaves with the morning sun behind them. Backlit foliage is
 * yellow, not green, and this is most of what makes the scene read as early
 * light rather than as the middle of the day.
 */
const LIT = ['#8cba4b', '#9dc856', '#aed466', '#bfe079', '#d2ea92'] as const;

const BUSH = ['#234420', '#2b5226', '#32602c', '#1c3a19', '#2f5a29'] as const;
const BUSH_LIT = ['#6c9a3c', '#7cab46', '#8cba51'] as const;

/**
 * The leaves close enough to see are filled with a gradient rather than a
 * colour: dark where the leaf joins the stem, lighter out at the tip, which
 * is how a leaf is actually lit. Because every leaf is drawn along +x from
 * its own origin and then rotated into place, one set of left-to-right
 * gradients shades all of them correctly, whichever way they are pointing.
 *
 * The gradients themselves are declared in the template's <defs>.
 */
const DARK_G = ['url(#fw-lg1)', 'url(#fw-lg2)', 'url(#fw-lg3)'] as const;
const LIT_G = ['url(#fw-lg4)', 'url(#fw-lg5)', 'url(#fw-lg6)'] as const;
const BUSH_G = ['url(#fw-lg7)', 'url(#fw-lg8)', 'url(#fw-lg2)'] as const;
const BUSH_LIT_G = ['url(#fw-lg9)', 'url(#fw-lg5)'] as const;

/** The body of a bush, lit on its crown and black underneath. */
const BUSH_MASS = ['url(#fw-bm1)', 'url(#fw-bm2)', 'url(#fw-bm3)'] as const;

const BARK = ['#463c31', '#3d352c', '#514738', '#342e27'] as const;
const BARK_LIT = ['#7a6a54', '#6d5e4a'] as const;
const BARK_FAR = ['#8f9a90', '#98a297', '#828d85'] as const;

const PETALS = ['#fbf8ee', '#ffffff', '#f7e6ec', '#f2e7cc', '#eef3f2'] as const;
const CORES = ['#dcb95e', '#c9a84e', '#e5cd7e'] as const;

const LITTER = ['#8a6b3d', '#7a5e34', '#96794a', '#6d5530'] as const;

/* ------------------------------------------------------------- the layers */

/**
 * The wall of foliage the whole scene sits against. This is the layer that
 * decides whether the view reads as a wood or as a park: without it the sky
 * shows through as a big empty band and nothing else can rescue it.
 *
 * Density falls off toward the upper left, where the sun is breaking through.
 */
function buildBackdrop(rand: () => number): Shape[] {
  const backdrop: Shape[] = [];

  // Held above the middle distance on purpose. The band between the canopy
  // and the undergrowth is where all the depth in the view lives: fill it in
  // and the wood becomes a green wall two feet from the glass.
  for (let i = 0; i < 58; i++) {
    const cx = between(rand, -80, VIEW_W + 80);
    const cy = between(rand, -110, 400);

    // Distance from the break in the canopy, normalised. Masses near it are
    // thinner and paler; masses far from it close up solid.
    const gap = Math.hypot((cx - 230) / VIEW_W, (cy - 120) / VIEW_H);
    const open = Math.max(0, 1 - gap * 2.1);
    if (rand() < open * 0.75) continue;

    const r = between(rand, 90, 230);
    backdrop.push({
      d: blob(rand, cx, cy, r, r * between(rand, 0.5, 0.85), 10, 0.3),
      fill: rand() < 0.45 ? pick(rand, HAZE) : pick(rand, FAR),
      opacity: n(between(rand, 0.24, 0.55) * (1 - open * 0.5)),
    });
  }

  return backdrop;
}

/** The few places the sky actually reaches the ground. Blown out, because
    that is what happens when the rest of the frame is exposed for foliage. */
function buildSkyHoles(rand: () => number): SkyHole[] {
  const holes: SkyHole[] = [];
  for (let i = 0; i < 14; i++) {
    const cx = between(rand, 40, 640);
    const cy = between(rand, -30, 330);
    holes.push({
      cx: n(cx),
      cy: n(cy),
      rx: n(between(rand, 14, 62)),
      ry: n(between(rand, 10, 40)),
      opacity: n(between(rand, 0.35, 0.95)),
    });
  }
  return holes;
}

/**
 * A roofline, a long way off through the trees. Two curved eaves and a
 * ridge — the whole reason the wood on this page is the one it is.
 *
 * Kept at the edge of visibility on purpose: from a window, at this
 * distance, in this mist, that is all you would get.
 */
function buildMonastery(): Shape[] {
  const x = 322;
  const y = 470;
  const w = 104;

  // A hip roof with the eaves turned up at the corners.
  const roof =
    `M${x} ${y - 46}` +
    `C${x + w * 0.35} ${y - 34} ${x + w * 0.7} ${y - 16} ${x + w} ${y - 2}` +
    `C${x + w * 1.1} ${y + 2} ${x + w * 1.14} ${y + 7} ${x + w * 1.06} ${y + 9}` +
    `L${x - w * 1.06} ${y + 9}` +
    `C${x - w * 1.14} ${y + 7} ${x - w * 1.1} ${y + 2} ${x - w} ${y - 2}` +
    `C${x - w * 0.7} ${y - 16} ${x - w * 0.35} ${y - 34} ${x} ${y - 46}Z`;

  // The hall under it, and the platform it stands on.
  const hall = `M${x - w * 0.72} ${y + 9}L${x + w * 0.72} ${y + 9}L${x + w * 0.78} ${y + 52}L${x - w * 0.78} ${y + 52}Z`;
  const base = `M${x - w * 0.92} ${y + 52}L${x + w * 0.92} ${y + 52}L${x + w * 0.96} ${y + 60}L${x - w * 0.96} ${y + 60}Z`;

  // Dark enough to sit against the lit mist behind it, faint enough to stay
  // a long way off. It is meant to be the thing you notice on the second
  // look, not the first.
  return [
    { d: roof, fill: '#4f6159', opacity: 0.6 },
    { d: hall, fill: '#5d6d63', opacity: 0.48 },
    { d: base, fill: '#4f6159', opacity: 0.42 },
  ];
}

/** A trunk: tapered, leaning, and lit down one edge. */
function trunkPath(
  x: number,
  baseY: number,
  h: number,
  lean: number,
  bw: number,
): string {
  const topY = baseY - h;
  const tw = bw * 0.38;
  return (
    `M${n(x - bw)} ${n(baseY)}` +
    `C${n(x - bw * 0.65 + lean * 0.3)} ${n(baseY - h * 0.5)} ` +
    `${n(x - tw + lean * 0.72)} ${n(topY + h * 0.26)} ${n(x - tw + lean)} ${n(topY)}` +
    `L${n(x + tw + lean)} ${n(topY)}` +
    `C${n(x + tw + lean * 0.72)} ${n(topY + h * 0.26)} ` +
    `${n(x + bw * 0.65 + lean * 0.3)} ${n(baseY - h * 0.5)} ${n(x + bw)} ${n(baseY)}Z`
  );
}

/** Thin, pale, and half-lost in the mist. Vertical lines at this distance
    are what give a wood its depth — take them out and it flattens. */
function buildFarTrunks(rand: () => number): Shape[] {
  const trunks: Shape[] = [];
  for (let i = 0; i < 18; i++) {
    const x = between(rand, -30, VIEW_W + 30);
    const baseY = HORIZON + between(rand, -20, 40);
    trunks.push({
      d: trunkPath(x, baseY, between(rand, 230, 470), between(rand, -18, 18), between(rand, 3.5, 8)),
      fill: pick(rand, BARK_FAR),
      opacity: n(between(rand, 0.3, 0.6)),
    });
  }
  return trunks;
}

/**
 * The trees you could walk to: heavy trunks with a lit edge and a few strips
 * of bark, under a canopy built from a lot of overlapping masses. Never one
 * shape — a single blob reads as a lollipop, and twenty overlapping ones read
 * as a tree.
 */
function buildMidTrees(rand: () => number): {
  midTrunks: Shape[];
  midCanopy: Shape[];
  canopyDetail: Shape[];
} {
  const midTrunks: Shape[] = [];
  const midCanopy: Shape[] = [];
  const canopyDetail: Shape[] = [];

  for (const baseX of [-10, 130, 275, 420, 560, 700, 840, 985]) {
    const x = baseX + between(rand, -34, 34);
    const baseY = HORIZON + between(rand, 20, 95);
    // Tuned so the crowns land in the top third. Taller than this and every
    // crown is off the top edge, leaving the middle distance as trunks in
    // fog; shorter and the canopy comes down over the depth entirely.
    const h = between(rand, 355, 485);
    const lean = between(rand, -40, 40);
    const bw = between(rand, 14, 27);

    midTrunks.push({
      d: trunkPath(x, baseY, h, lean, bw),
      fill: pick(rand, BARK),
      opacity: n(between(rand, 0.78, 0.95)),
    });

    // The sun is to the left, so the left edge of every trunk carries a
    // narrow strip of light. This one detail turns a flat silhouette into
    // something cylindrical.
    midTrunks.push({
      d: trunkPath(x - bw * 0.62, baseY, h, lean, bw * 0.26),
      fill: pick(rand, BARK_LIT),
      opacity: n(between(rand, 0.3, 0.55)),
    });

    // Bark, as a few broken vertical strips rather than as a texture.
    const strips = Math.round(between(rand, 2, 4));
    for (let s = 0; s < strips; s++) {
      const sy = baseY - between(rand, 0.1, 0.8) * h;
      const sh = between(rand, 40, 130);
      midTrunks.push({
        d: trunkPath(
          x + between(rand, -bw * 0.5, bw * 0.5),
          sy,
          sh,
          lean * 0.15,
          between(rand, 1.5, 3.5),
        ),
        fill: '#241f19',
        opacity: n(between(rand, 0.16, 0.34)),
      });
    }

    // The crown sits on the leaning top of the trunk, not above the root.
    const cx = x + lean;
    const cy = baseY - h - between(rand, -30, 60);
    const masses = Math.round(between(rand, 12, 20));

    for (let i = 0; i < masses; i++) {
      const ox = between(rand, -170, 170);
      const oy = between(rand, -120, 95);
      const rx = between(rand, 55, 135);
      const ry = rx * between(rand, 0.55, 0.85);
      const path = blob(rand, cx + ox, cy + oy, rx, ry, 10, 0.32);

      // Masses on the sunward shoulder of the crown are lit from behind.
      const sunward = ox < 0 && oy < 20;
      const tone = sunward && rand() < 0.4 ? pick(rand, LIT) : pick(rand, MID);

      // Every mass twice: the shadowed underside, then the surface. Foliage
      // without this reads as cut paper.
      midCanopy.push({
        d: blob(rand, cx + ox + 9, cy + oy + 13, rx, ry, 10, 0.32),
        fill: '#1d3819',
        opacity: n(between(rand, 0.3, 0.5)),
      });
      midCanopy.push({
        d: path,
        fill: tone,
        opacity: n(between(rand, 0.72, 0.96)),
      });
    }

    // Individual leaves scattered around the edge of the crown. The masses
    // give the canopy its shape; without these it keeps a clean curved
    // outline, and no tree has one.
    const detail = Math.round(between(rand, 26, 44));
    for (let i = 0; i < detail; i++) {
      const a = between(rand, 0, 360);
      const rr = between(rand, 0.75, 1.15);
      const lx = cx + Math.cos(a * RAD) * 175 * rr;
      const ly = cy + Math.sin(a * RAD) * 130 * rr;
      const len = between(rand, 13, 26);
      canopyDetail.push({
        d: leafPath(len, len * 0.3, len * 0.08),
        transform: `translate(${n(lx)} ${n(ly)}) rotate(${n(between(rand, -180, 180))})`,
        fill: rand() < 0.3 ? pick(rand, LIT) : pick(rand, MID),
        opacity: n(between(rand, 0.5, 0.9)),
      });
    }
  }

  return { midTrunks, midCanopy, canopyDetail };
}

/**
 * Leaves arranged along a curving stem, alternating sides and shrinking
 * toward the tip.
 *
 * The stem is a quadratic curve, so the tangent at any point along it is
 * cheap to work out — and putting each leaf on the tangent is what makes the
 * result read as one branch rather than as leaves dropped near a line.
 */
function buildLeaves(
  rand: () => number,
  cfg: {
    length: number;
    bend: number;
    leafLen: number;
    count: number;
    palette: readonly string[];
    litPalette: readonly string[];
    litChance: number;
    veins: boolean;
  },
): Leaf[] {
  const { length, bend, leafLen, count, palette, litPalette, litChance, veins } = cfg;
  const leaves: Leaf[] = [];

  for (let i = 0; i <= count; i++) {
    // Jittered rather than evenly stepped. Evenly spaced leaves are the
    // loudest tell that a branch was generated rather than grown.
    const t = Math.min(1, Math.max(0.05, 0.08 + ((i + between(rand, -0.4, 0.4)) / count) * 0.92));
    const x = 2 * (1 - t) * t * (length * 0.5) + t * t * length;
    const y = 2 * (1 - t) * t * (bend * 0.35) + t * t * bend;
    const tangent =
      Math.atan2(0.7 * bend * (1 - t) + 1.3 * bend * t, length) / RAD;

    // The leaf at the very end points straight along the stem; every other
    // one alternates sides.
    const last = i === count;
    const spread = last ? 0 : between(rand, 30, 68) * (i % 2 === 0 ? -1 : 1);

    const len = leafLen * (1 - t * 0.38) * between(rand, 0.55, 1.45);

    // A third of the leaves on any branch are turned close to edge-on, and
    // show as slivers. Drawing every leaf face-on is what gives generated
    // foliage its plastic, garland-like look.
    const edgeOn = rand() < 0.3;
    const wide = len * (edgeOn ? between(rand, 0.05, 0.12) : between(rand, 0.22, 0.36));
    const tip = len * between(rand, -0.16, 0.16);

    // Leaves out at the tips are the ones with nothing in front of them, so
    // they are the ones the sun gets through.
    const lit = rand() < litChance * (0.5 + t);

    leaves.push({
      d: leafPath(len, wide, tip),
      // Only the large near leaves carry a midrib. Below about this size it
      // is a node per leaf spent on something nobody can see, and every node
      // in this layer is repainted on every frame of the wind.
      vein: veins && len > 34 ? leafVein(len, tip) : null,
      transform: `translate(${n(x)} ${n(y)}) rotate(${n(tangent + spread)})`,
      fill: lit ? pick(rand, litPalette) : pick(rand, palette),
      opacity: n(between(rand, 0.88, 1)),
    });
  }

  return leaves;
}

/**
 * Amplitude buckets. Kept as classes rather than as inline values so the
 * whole wind can be retuned from the stylesheet, in one place.
 */
const swayBucket = (rand: () => number, lo: number, hi: number) =>
  `sway sway--${Math.round(between(rand, lo, hi))}`;

/**
 * A branch at the window: a main stem, and three to five branchlets hung off
 * it, each with its own leaves. The branchlets are the point — a single line
 * of alternating leaves is a fern, and a branch that forks is a tree.
 */
function buildSpray(
  rand: () => number,
  cfg: {
    x: number;
    y: number;
    angle: number;
    length: number;
    bend: number;
    leafLen: number;
    palette: readonly string[];
    litPalette: readonly string[];
    litChance: number;
    swayLo: number;
    swayHi: number;
    durLo: number;
    durHi: number;
  },
): Spray {
  const { length, bend, leafLen } = cfg;
  const twigs: Twig[] = [];

  const stemColor = pick(rand, BARK);

  // The main branch.
  twigs.push({
    place: '',
    stem: `M0 0Q${n(length * 0.5)} ${n(bend * 0.35)} ${n(length)} ${n(bend)}`,
    width: n(leafLen * 0.13),
    color: stemColor,
    leaves: buildLeaves(rand, {
      length,
      bend,
      leafLen,
      // Packed tight. Spacing leaves evenly along a stem is what turns a
      // branch into a diagram of a branch.
      count: Math.round(between(rand, 7, 10)),
      palette: cfg.palette,
      litPalette: cfg.litPalette,
      litChance: cfg.litChance,
      veins: true,
    }),
  });

  // Branchlets, attached along it and swept back toward the tip.
  const forks = Math.round(between(rand, 4, 6));
  for (let f = 0; f < forks; f++) {
    const t = between(rand, 0.22, 0.82);
    const ax = 2 * (1 - t) * t * (length * 0.5) + t * t * length;
    const ay = 2 * (1 - t) * t * (bend * 0.35) + t * t * bend;
    const tangent =
      Math.atan2(0.7 * bend * (1 - t) + 1.3 * bend * t, length) / RAD;

    const side = f % 2 === 0 ? -1 : 1;
    const twigLen = length * between(rand, 0.3, 0.55);
    const twigBend = between(rand, -40, 40);
    const twigLeaf = leafLen * between(rand, 0.7, 0.95);

    twigs.push({
      place: `translate(${n(ax)} ${n(ay)}) rotate(${n(tangent + between(rand, 26, 52) * side)})`,
      stem: `M0 0Q${n(twigLen * 0.5)} ${n(twigBend * 0.35)} ${n(twigLen)} ${n(twigBend)}`,
      width: n(twigLeaf * 0.1),
      color: stemColor,
      leaves: buildLeaves(rand, {
        length: twigLen,
        bend: twigBend,
        leafLen: twigLeaf,
        count: Math.round(between(rand, 5, 7)),
        palette: cfg.palette,
        litPalette: cfg.litPalette,
        litChance: cfg.litChance * 1.25,
        veins: true,
      }),
    });
  }

  return {
    place: `translate(${n(cfg.x)} ${n(cfg.y)}) rotate(${n(cfg.angle)})`,
    pivot: `${n(cfg.x)}px ${n(cfg.y)}px`,
    swayClass: swayBucket(rand, cfg.swayLo, cfg.swayHi),
    swayDur: `${n(between(rand, cfg.durLo, cfg.durHi))}s`,
    // Negative delays start every branch part-way through a gust, so nothing
    // on the page begins moving at the same instant.
    swayDelay: `${n(-between(rand, 0, 12))}s`,
    flutterClass: `flutter flutter--${Math.round(between(rand, 1, 3))}`,
    flutterDur: `${n(between(rand, 2.4, 4.6))}s`,
    flutterDelay: `${n(-between(rand, 0, 5))}s`,
    twigs,
  };
}

/**
 * The middle distance under the trees: scrub, bracken, whatever is growing
 * where the light gets through. Blurred with the rest of its layer, so it is
 * mass and tone rather than individual leaves.
 */
function buildUnderstory(rand: () => number): Shape[] {
  const understory: Shape[] = [];

  for (let i = 0; i < 14; i++) {
    const cx = between(rand, -40, VIEW_W + 40);
    const cy = between(rand, HORIZON - 30, HORIZON + 130);
    const rx = between(rand, 70, 165);
    const ry = rx * between(rand, 0.35, 0.6);

    understory.push({
      d: blob(rand, cx, cy + 10, rx, ry, 11, 0.3),
      fill: '#26421f',
      opacity: n(between(rand, 0.3, 0.5)),
    });
    understory.push({
      d: blob(rand, cx, cy, rx, ry, 11, 0.3),
      fill: pick(rand, MID),
      opacity: n(between(rand, 0.6, 0.9)),
    });

    // A fringe of leaves along the top, so the mass has an edge.
    const sprays = Math.round(between(rand, 5, 9));
    for (let s = 0; s < sprays; s++) {
      const a = between(rand, -160, -20);
      const ox = cx + Math.cos(a * RAD) * rx * between(rand, 0.3, 0.9);
      const oy = cy + Math.sin(a * RAD) * ry * between(rand, 0.3, 0.9);
      const leaves = buildLeaves(rand, {
        length: between(rand, 22, 46),
        bend: between(rand, -12, 12),
        leafLen: between(rand, 12, 22),
        count: Math.round(between(rand, 3, 6)),
        palette: MID,
        litPalette: LIT,
        litChance: a < -80 ? 0.3 : 0.1,
        veins: false,
      });
      const place = `translate(${n(ox)} ${n(oy)}) rotate(${n(a + between(rand, -18, 18))})`;
      for (const leaf of leaves) {
        understory.push({
          d: leaf.d,
          fill: leaf.fill,
          opacity: leaf.opacity,
          // Folded into one transform so a fringe leaf costs a single node.
          transform: `${place} ${leaf.transform}`,
        });
      }
    }
  }

  return understory;
}

/**
 * The band of lit mist the far trunks stand in. This is the depth of the
 * whole view: a bright, empty, horizontal gap between the dark canopy above
 * and the dark undergrowth below. Take it out and the wood flattens against
 * the glass, however much foliage is in front of it.
 */
function buildMistBands(rand: () => number): Mist[] {
  const mist: Mist[] = [];
  for (let i = 0; i < 9; i++) {
    mist.push({
      cx: n(between(rand, -40, VIEW_W + 40)),
      cy: n(between(rand, HORIZON - 120, HORIZON + 60)),
      rx: n(between(rand, 200, 430)),
      ry: n(between(rand, 30, 78)),
      opacity: n(between(rand, 0.35, 0.72)),
    });
  }
  return mist;
}

/**
 * The ground: overlapping soft masses rather than a horizon line, so the
 * floor recedes instead of stopping.
 */
function buildFloor(rand: () => number): Shape[] {
  const floor: Shape[] = [];
  const bands = [
    { y: HORIZON + 60, rx: 700, ry: 100, fill: '#587646', opacity: 0.5 },
    { y: HORIZON + 140, rx: 640, ry: 120, fill: '#456037', opacity: 0.62 },
    { y: HORIZON + 230, rx: 700, ry: 150, fill: '#33502a', opacity: 0.75 },
  ];

  for (const band of bands) {
    for (let i = 0; i < 3; i++) {
      floor.push({
        d: blob(
          rand,
          between(rand, 120, VIEW_W - 120),
          band.y + between(rand, -20, 20),
          band.rx * between(rand, 0.45, 0.7),
          band.ry * between(rand, 0.8, 1.2),
          10,
          0.22,
        ),
        fill: band.fill,
        opacity: n(band.opacity * between(rand, 0.8, 1)),
      });
    }
  }
  return floor;
}

/**
 * Last autumn, still on the ground. Warm against all that green, which is the
 * only reason they are here.
 */
function buildFallen(rand: () => number): Shape[] {
  const fallen: Shape[] = [];
  for (let i = 0; i < 30; i++) {
    const len = between(rand, 10, 24);
    const x = between(rand, 20, VIEW_W - 20);
    const y = between(rand, HORIZON + 120, VIEW_H - 6);
    fallen.push({
      d: leafPath(len, len * 0.32, len * 0.08),
      fill: pick(rand, LITTER),
      opacity: n(between(rand, 0.3, 0.72)),
      transform: `translate(${n(x)} ${n(y)}) rotate(${n(between(rand, -180, 180))})`,
    });
  }
  return fallen;
}

/** Five petals as one path, so a flower costs two nodes instead of six. */
function flowerPath(r: number, petalR: number): string {
  let d = '';
  for (let k = 0; k < 5; k++) {
    const a = (k * 72 - 90) * RAD;
    const cx = Math.cos(a) * r;
    const cy = Math.sin(a) * r;
    d +=
      `M${n(cx - petalR)} ${n(cy)}` +
      `a${n(petalR)} ${n(petalR)} 0 1 0 ${n(petalR * 2)} 0` +
      `a${n(petalR)} ${n(petalR)} 0 1 0 ${n(-petalR * 2)} 0`;
  }
  return d;
}

function makeFlower(rand: () => number, x: number, y: number, scale: number): Flower {
  const petalR = between(rand, 2.2, 4) * scale;
  return {
    transform: `translate(${n(x)} ${n(y)}) rotate(${n(between(rand, 0, 72))})`,
    petals: flowerPath(petalR * 1.15, petalR),
    petalFill: pick(rand, PETALS),
    coreFill: pick(rand, CORES),
    coreR: n(petalR * 0.66),
    opacity: n(between(rand, 0.78, 1)),
  };
}

/**
 * A bead of water: a small lens with one catchlight, offset toward the sun.
 * That offset is the whole trick — a plain white dot reads as dust, and a
 * lens with a catchlight reads as water.
 */
function makeDrop(
  rand: () => number,
  x: number,
  y: number,
  scale: number,
  shimmer: boolean,
): Drop {
  const rx = between(rand, 2.6, 6.2) * scale;
  const ry = rx * between(rand, 0.82, 1.05);
  return {
    cx: n(x),
    cy: n(y),
    rx: n(rx),
    ry: n(ry),
    hx: n(x - rx * 0.34),
    hy: n(y - ry * 0.36),
    hrx: n(rx * 0.32),
    hry: n(ry * 0.24),
    shimmer,
    delay: `${n(-between(rand, 0, 9))}s`,
  };
}

/**
 * The bushes below the window: a body drawn twice for volume, a heavy fringe
 * of leaves, and the flowers and dew sitting on them. All of it is one group,
 * so when the bush moves, what is on it moves with it — which is the only way
 * dew on a leaf ever looks like dew on a leaf.
 */
function buildClumps(rand: () => number): Clump[] {
  const clumps: Clump[] = [];
  const spots = [
    { x: 20, y: 690, rx: 205, ry: 125 },
    { x: 190, y: 755, rx: 185, ry: 110 },
    { x: 360, y: 682, rx: 170, ry: 102 },
    { x: 515, y: 762, rx: 200, ry: 118 },
    { x: 675, y: 686, rx: 178, ry: 104 },
    { x: 840, y: 758, rx: 195, ry: 115 },
    { x: 985, y: 690, rx: 185, ry: 108 },
  ];

  for (const spot of spots) {
    const leaves: Leaf[] = [];
    const flowers: Flower[] = [];
    const drops: Drop[] = [];

    const sprays = Math.round(between(rand, 13, 18));
    for (let s = 0; s < sprays; s++) {
      const a = between(rand, -172, -8);
      const ox = spot.x + Math.cos(a * RAD) * spot.rx * between(rand, 0.2, 0.95);
      const oy = spot.y + Math.sin(a * RAD) * spot.ry * between(rand, 0.2, 0.95);

      const branch = buildLeaves(rand, {
        length: between(rand, 34, 76),
        bend: between(rand, -18, 18),
        leafLen: between(rand, 18, 34),
        count: Math.round(between(rand, 5, 8)),
        palette: BUSH_G,
        litPalette: BUSH_LIT_G,
        // Leaves pointing up and to the left are the ones the sun reaches.
        litChance: a < -80 ? 0.48 : 0.12,
        veins: false,
      });

      const place = `translate(${n(ox)} ${n(oy)}) rotate(${n(a + between(rand, -22, 22))})`;
      for (const leaf of branch) {
        leaves.push({ ...leaf, transform: `${place} ${leaf.transform}` });
      }

      // Whatever is sitting on this spray, placed against its base so it
      // lands on the foliage rather than in front of it.
      //
      // Flowers arrive in heads of three to seven rather than one at a time.
      // Evenly sprinkled single flowers are the thing that makes drawn
      // undergrowth look like wrapping paper.
      if (rand() < 0.32) {
        const head = Math.round(between(rand, 3, 7));
        const hx = ox + between(rand, -22, 22);
        const hy = oy + between(rand, -18, 8);
        for (let f = 0; f < head; f++) {
          flowers.push(
            makeFlower(
              rand,
              hx + between(rand, -13, 13),
              hy + between(rand, -10, 10),
              between(rand, 0.65, 1.1),
            ),
          );
        }
      }
      if (rand() < 0.7) {
        drops.push(
          makeDrop(
            rand,
            ox + between(rand, -30, 30),
            oy + between(rand, -18, 18),
            0.85,
            rand() < 0.08,
          ),
        );
      }
    }

    clumps.push({
      // The underside, offset down and right, away from the light.
      shadow: blob(rand, spot.x + 12, spot.y + 18, spot.rx, spot.ry, 13, 0.24),
      shadowFill: '#132810',
      mass: blob(rand, spot.x, spot.y, spot.rx, spot.ry, 13, 0.24),
      // A vertical gradient rather than a colour: light on the crown of the
      // bush, black underneath where nothing reaches. A flat fill here is
      // what made the undergrowth read as cut paper.
      massFill: pick(rand, BUSH_MASS),
      massOpacity: n(between(rand, 0.88, 0.99)),
      // A bush bends from where it is rooted, which is below its own centre.
      pivot: `${n(spot.x)}px ${n(spot.y + spot.ry)}px`,
      swayClass: swayBucket(rand, 1, 2),
      swayDur: `${n(between(rand, 7.5, 12))}s`,
      swayDelay: `${n(-between(rand, 0, 10))}s`,
      leaves,
      flowers,
      drops,
    });
  }

  return clumps;
}

/**
 * Grass, as tapered slivers rather than as strokes — a stroked line is the
 * same width at the tip as at the root, and grass is not. Split into three
 * bands so the whole lawn does not lean as one piece.
 */
function buildBands(rand: () => number): BladeBand[] {
  const bands: BladeBand[] = [];

  for (let b = 0; b < 3; b++) {
    const blades: Shape[] = [];
    for (let i = 0; i < 46; i++) {
      const x = between(rand, -10, VIEW_W + 10);
      const y = between(rand, HORIZON + 150, VIEW_H + 14);
      // Blades nearer the bottom of the frame are nearer the window, so
      // taller.
      const h = between(rand, 26, 78) * (0.55 + (y - HORIZON) / 420);
      const bend = between(rand, -30, 30);
      const w = between(rand, 1.5, 3.4);
      blades.push({
        d:
          `M${n(x - w)} ${n(y)}Q${n(x + bend * 0.3)} ${n(y - h * 0.6)} ${n(x + bend)} ${n(y - h)}` +
          `Q${n(x + bend * 0.1)} ${n(y - h * 0.55)} ${n(x + w)} ${n(y)}Z`,
        fill: rand() < 0.28 ? pick(rand, BUSH_LIT) : pick(rand, BUSH),
        opacity: n(between(rand, 0.6, 0.96)),
      });
    }

    bands.push({
      blades,
      swayClass: `sway sway--${b === 2 ? 3 : 2}`,
      swayDur: `${n(between(rand, 4.6, 7.2))}s`,
      swayDelay: `${n(-between(rand, 0, 6))}s`,
      pivot: `500px ${VIEW_H}px`,
    });
  }

  return bands;
}

/** Flowers and dew out in the grass, where there is no bush to ride on. */
function buildScatter(rand: () => number): { flowers: Flower[]; drops: Drop[] } {
  const flowers: Flower[] = [];
  const drops: Drop[] = [];

  for (let i = 0; i < 9; i++) {
    const y = HORIZON + 130 + Math.pow(rand(), 0.7) * (VIEW_H - HORIZON - 110);
    const x = between(rand, -10, VIEW_W + 10);
    const depth = (y - HORIZON) / (VIEW_H - HORIZON);
    const head = Math.round(between(rand, 2, 6));
    for (let f = 0; f < head; f++) {
      flowers.push(
        makeFlower(
          rand,
          x + between(rand, -16, 16),
          y + between(rand, -11, 11),
          (0.45 + depth * 0.7) * between(rand, 0.75, 1.15),
        ),
      );
    }
  }

  for (let i = 0; i < 22; i++) {
    const y = HORIZON + 120 + Math.pow(rand(), 0.6) * (VIEW_H - HORIZON - 90);
    const depth = (y - HORIZON) / (VIEW_H - HORIZON);
    drops.push(
      makeDrop(rand, between(rand, -6, VIEW_W + 6), y, 0.4 + depth * 0.7, i % 8 === 0),
    );
  }

  return { flowers, drops };
}

/**
 * Shafts of light coming in over the left shoulder of the wood. Wide, soft,
 * and changing only in brightness — a shaft that moves reads as a searchlight.
 */
function buildRays(rand: () => number): Ray[] {
  const rays: Ray[] = [];
  const slant = 385; // how far a shaft travels sideways over the full height

  for (let i = 0; i < 6; i++) {
    const top = between(rand, -180, 430);
    const wTop = between(rand, 22, 74);
    const wBottom = wTop * between(rand, 1.4, 2.8);
    rays.push({
      d:
        `M${n(top)} -60L${n(top + wTop)} -60` +
        `L${n(top + slant + wBottom)} ${VIEW_H + 60}L${n(top + slant)} ${VIEW_H + 60}Z`,
      dur: `${n(between(rand, 11, 19))}s`,
      delay: `${n(-between(rand, 0, 12))}s`,
    });
  }
  return rays;
}

/**
 * The branches at the window: the only things in the scene close enough to be
 * sharp, and the things the wind is actually read from. They cross the
 * opening rather than sitting politely around its edges — there is a tree
 * right outside, not a border.
 */
function buildNear(rand: () => number): Spray[] {
  const near: Spray[] = [];

  // Hanging in over the head of the window.
  for (const branch of [
    { x: 30, angle: 66 },
    { x: 180, angle: 86 },
    { x: 330, angle: 72 },
    { x: 490, angle: 96 },
    { x: 640, angle: 74 },
    { x: 790, angle: 100 },
    { x: 930, angle: 80 },
  ]) {
    near.push(
      buildSpray(rand, {
        x: branch.x + between(rand, -30, 30),
        y: between(rand, -80, -10),
        angle: branch.angle + between(rand, -18, 18),
        length: between(rand, 230, 400),
        bend: between(rand, -90, 90),
        // Large. These are the leaves nearest the glass, and a branch a
        // metre from your face has a handful of big leaves on it, not a
        // hundred small even ones.
        leafLen: between(rand, 62, 104),
        palette: DARK_G,
        litPalette: LIT_G,
        litChance: 0.34,
        swayLo: 3,
        swayHi: 6,
        durLo: 5.5,
        durHi: 9.5,
      }),
    );
  }

  // Reaching in from the sides, at eye level.
  for (const branch of [
    // Held to the top corners and the bottom edges. Branches across the
    // middle would close off the one part of the view that has distance in
    // it.
    { x: -50, y: 165, angle: 34, lit: 0.42 },
    { x: -34, y: 640, angle: -40, lit: 0.3 },
    { x: VIEW_W + 50, y: 150, angle: 146, lit: 0.22 },
    { x: VIEW_W + 34, y: 625, angle: 222, lit: 0.18 },
  ]) {
    near.push(
      buildSpray(rand, {
        x: branch.x,
        y: branch.y + between(rand, -40, 40),
        angle: branch.angle + between(rand, -12, 12),
        length: between(rand, 190, 330),
        bend: between(rand, -60, 60),
        leafLen: between(rand, 54, 88),
        palette: DARK_G,
        litPalette: LIT_G,
        litChance: branch.lit,
        swayLo: 2,
        swayHi: 5,
        durLo: 6,
        durHi: 11,
      }),
    );
  }

  return near;
}

/**
 * Pollen and seed fluff caught in the light. Almost invisible, and the scene
 * is noticeably dead without it.
 */
function buildMotes(rand: () => number): Mote[] {
  const motes: Mote[] = [];
  for (let i = 0; i < 12; i++) {
    motes.push({
      cx: n(between(rand, 20, VIEW_W - 20)),
      cy: n(between(rand, 90, VIEW_H - 60)),
      r: n(between(rand, 1.1, 3)),
      opacity: n(between(rand, 0.3, 0.85)),
      driftClass: `mote mote--${(i % 3) + 1}`,
      dur: `${n(between(rand, 16, 32))}s`,
      delay: `${n(-between(rand, 0, 24))}s`,
    });
  }
  return motes;
}

/* ------------------------------------------------------------------ build */

/**
 * Built once, at module load. The scene never changes, so there is no reason
 * for every instance of the component — let alone every change-detection
 * pass — to pay for it again.
 */
export const SCENE: Scene = (() => {
  const rand = seeded(20260912);

  const backdrop = buildBackdrop(rand);
  const skyHoles = buildSkyHoles(rand);
  const farTrunks = buildFarTrunks(rand);
  const mistBands = buildMistBands(rand);
  const { midTrunks, midCanopy, canopyDetail } = buildMidTrees(rand);
  const understory = buildUnderstory(rand);
  const floor = buildFloor(rand);
  const fallen = buildFallen(rand);
  const clumps = buildClumps(rand);
  const bands = buildBands(rand);
  const scatter = buildScatter(rand);

  return {
    backdrop,
    skyHoles,
    monastery: buildMonastery(),
    farTrunks,
    mistBands,
    midTrunks,
    midCanopy,
    canopyDetail,
    understory,
    floor,
    fallen,
    clumps,
    bands,
    flowers: scatter.flowers,
    drops: scatter.drops,
    rays: buildRays(rand),
    near: buildNear(rand),
    motes: buildMotes(rand),
  };
})();
