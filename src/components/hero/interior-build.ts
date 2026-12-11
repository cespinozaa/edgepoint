/**
 * Hero drawing: a corner of a commercial room being built out, in the same
 * canvas wireframe style as the original tower.
 *
 *   1. Framing    floor and ceiling track, then metal studs at 16" on center
 *   2. Hanging    drywall sheets set onto the studs and screwed off
 *   3. Finishing  joints taped and mudded, corner bead at the door, sanded smooth
 *   4. Ceiling    wall angle, hanger wires, main runners, cross tees, then tiles
 *   5. Building   the camera pulls back and the rest of the building goes up
 *                 around the room: floor plates, columns, glass and roof, then
 *                 the other offices on every floor, and the lights come on
 *
 * Units are feet. The room is 16' x 12' with 10' walls and a 9' ceiling, and
 * is the corner office on level 2 of a four-storey building.
 */
import { clamp, easeInOut, easeOut } from '@/lib/math'

export interface BuildHud {
  phase: HTMLElement
  countLabel: HTMLElement
  count: HTMLElement
  stage: HTMLElement
  bar: HTMLElement
  /** The readout panel; the drawing is framed to stay clear of it where it floats over the canvas. */
  panel: HTMLElement
}

export interface InteriorBuild {
  /** Re-measure the canvas (call on resize). */
  fit(): void
  /** Advance the animation by `dt` seconds and redraw. */
  step(dt: number): void
  /** Start the build again from an empty slab. */
  replay(): void
  /** Cursor position over the drawing, 0..1 on each axis (0.5 = centre). */
  pointer(x: number, y: number): void
}

export const PHASES = 5

// ---------------------------------------------------------------- scene ---

const H = 10 // wall height (studs run to the structure)
const C = 9 // ceiling height
const DECK = 11 // structure above the ceiling
const HALF = 0.15 // half the depth of a 3-5/8" stud
const FACE = 0.2 // drywall face, measured from the stud centreline
const OC = 4 / 3 // 16" on center
const DOOR = { s0: 7.5, s1: 10.5, h: 7 } // door opening in the side wall

interface Wall {
  x0: number
  z0: number
  dx: number
  dz: number
  nx: number // normal, pointing into the room
  nz: number
  len: number
}
const WALLS: Wall[] = [
  { x0: -8, z0: -6, dx: 1, dz: 0, nx: 0, nz: 1, len: 16 }, // back wall
  { x0: -8, z0: -6, dx: 0, dz: 1, nx: 1, nz: 0, len: 12 }, // side wall, with the door
]
const hasDoor = (w: number) => w === 1

/** A point on a wall: `s` along it, `y` up, `t` out from the centreline into the room. */
type V3 = [number, number, number]
function wp(w: Wall, s: number, y: number, t: number): V3 {
  return [w.x0 + w.dx * s + w.nx * t, y, w.z0 + w.dz * s + w.nz * t]
}

// ------------------------------------------------------------- timeline ---
// Build-clock seconds. SPEED turns them into real seconds.

const SPEED = 1.4
const T_TRACK_F = 0.9
const T_TRACK_C = 1.2
const T_STUDS = 1.5
const STUD_DUR = 0.45
const T_HANG = 4.4
const SHEET_DUR = 0.6
const T_FIN = 6.9
const JOINT_DUR = 1.0
const T_CEIL = 9.6
const T_TILE = 12.0
const TILE_DUR = 0.55

// framing members --------------------------------------------------------
interface Member {
  w: number
  s0: number // along the wall (s0 === s1 for a stud)
  s1: number
  y0: number
  y1: number
  start: number
}
const MEMBERS: Member[] = []
const studTime = (s: number) => T_STUDS + (s / 16) * 2.2
WALLS.forEach((w, wi) => {
  const n = Math.round(w.len / OC)
  for (let i = 0; i <= n; i++) {
    const s = i * OC
    const inDoor = hasDoor(wi) && s > DOOR.s0 && s < DOOR.s1
    // studs inside the door opening become short cripples above the header
    MEMBERS.push({ w: wi, s0: s, s1: s, y0: inDoor ? DOOR.h : 0, y1: H, start: studTime(s) + (inDoor ? 0.35 : 0) })
  }
  if (hasDoor(wi)) {
    for (const s of [DOOR.s0, DOOR.s1]) MEMBERS.push({ w: wi, s0: s, s1: s, y0: 0, y1: H, start: studTime(s) })
    MEMBERS.push({ w: wi, s0: DOOR.s0, s1: DOOR.s1, y0: DOOR.h, y1: DOOR.h, start: studTime(DOOR.s1) + 0.15 })
  }
})
export const STUD_COUNT = MEMBERS.length

// drywall sheets (4' wide, full height) ----------------------------------
interface Sheet {
  w: number
  a: number
  b: number
  shape: [number, number][] // outline in (s, y)
  start: number
}
function sheetShape(w: number, a: number, b: number): [number, number][] {
  if (!hasDoor(w)) return [[a, 0], [b, 0], [b, H], [a, H]]
  const o0 = Math.max(a, DOOR.s0)
  const o1 = Math.min(b, DOOR.s1)
  if (o0 >= o1) return [[a, 0], [b, 0], [b, H], [a, H]]
  const pts: [number, number][] = []
  if (o0 > a) pts.push([a, 0], [o0, 0])
  pts.push([o0, DOOR.h], [o1, DOOR.h])
  if (o1 < b) pts.push([o1, 0], [b, 0])
  pts.push([b, H], [a, H])
  return pts
}
const SHEET_ORDER: [number, number][] = [[0, 0], [1, 0], [0, 4], [1, 4], [0, 8], [1, 8], [0, 12]]
const SHEETS: Sheet[] = SHEET_ORDER.map(([w, a], k) => ({
  w,
  a,
  b: a + 4,
  shape: sheetShape(w, a, a + 4),
  start: T_HANG + k * 0.3,
}))
export const SHEET_COUNT = SHEETS.length

// finishing: taped joints and corner bead -------------------------------
interface Joint {
  w: number[] // walls it sits on (the inside corner sits on both)
  path: [number, number, number][] // [wall, s, y] points
  start: number
  bead?: boolean
}
const JOINT_PATHS: Omit<Joint, 'start'>[] = [
  { w: [0, 1], path: [[0, 0, 0], [0, 0, H]] },
  { w: [0], path: [[0, 4, 0], [0, 4, H]] },
  { w: [1], path: [[1, 4, 0], [1, 4, H]] },
  { w: [0], path: [[0, 8, 0], [0, 8, H]] },
  { w: [1], path: [[1, 8, DOOR.h], [1, 8, H]] },
  { w: [0], path: [[0, 12, 0], [0, 12, H]] },
  { w: [1], path: [[1, DOOR.s0, 0], [1, DOOR.s0, DOOR.h], [1, DOOR.s1, DOOR.h], [1, DOOR.s1, 0]], bead: true },
]
const JOINTS: Joint[] = JOINT_PATHS.map((j, k) => ({ ...j, start: T_FIN + k * 0.28 }))
export const JOINT_COUNT = JOINTS.length
/** When each wall's last joint is done, the sheet seams disappear. */
const SMOOTH = WALLS.map((_, wi) =>
  Math.max(...JOINTS.filter((j) => j.w.includes(wi)).map((j) => j.start + JOINT_DUR)),
)

// acoustical ceiling -------------------------------------------------------
const GRID_X0 = -8 + FACE // ceiling meets the wall faces
const GRID_Z0 = -6 + FACE
const MAINS = [-4, 0, 4] // main runners, 4' apart, along x
const WIRES: [number, number][] = []
for (const z of MAINS) for (const x of [-6, -2, 2, 6]) WIRES.push([x, z])
const CROSS4 = [-6, -4, -2, 0, 2, 4, 6, 8] // 4' cross tees, along z (8 = open edge)
const CROSS2 = [-2, 2, 6] // 2' cross tees, along x (6 = open edge)
const FIXTURES = [
  { x0: -4, x1: -2, z0: -4, z1: 0, start: T_TILE },
  { x0: 2, x1: 4, z0: 0, z1: 4, start: T_TILE + 0.15 },
]
const inFixture = (x: number, z: number) => FIXTURES.some((f) => x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1)

interface Tile {
  x0: number
  x1: number
  z0: number
  z1: number
  start: number
}
const TILES: Tile[] = []
{
  const cells: { i: number; j: number }[] = []
  for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) if (!inFixture(-7 + 2 * i, -5 + 2 * j)) cells.push({ i, j })
  cells.sort((p, q) => p.i + p.j - (q.i + q.j) || p.i - q.i)
  cells.forEach(({ i, j }, k) =>
    TILES.push({
      x0: Math.max(-8 + 2 * i, GRID_X0),
      x1: -6 + 2 * i,
      z0: Math.max(-6 + 2 * j, GRID_Z0),
      z1: -4 + 2 * j,
      start: T_TILE + 0.3 + k * 0.045,
    }),
  )
}
export const TILE_COUNT = TILES.length

const TF = Math.max(...TILES.map((t) => t.start + TILE_DUR)) // the room is finished

// ------------------------------------------------------------- building ---
// A four-storey office building, 60' along the street. The room is the corner
// office on level 2: its open sides are against the glass and its door opens
// onto the corridor. Level 4 steps back behind a terrace, under a roof that
// cantilevers out over it, and a canopy marks the entrance.

const FF = 12 // floor to floor
const GRADE = -FF
const FLOORS = [GRADE, 0, FF, 2 * FF] // levels 1 to 4; this room is on level 2
const ROOF = 3 * FF
const BX0 = -23, BX1 = 9, BZ0 = -53, BZ1 = 7 // footprint, 32' deep x 60' along the street
const SETBACK = 1 // level 4's glass line, behind the terrace
const BCX = (BX0 + BX1) / 2, BCZ = (BZ0 + BZ1) / 2
const LEVELS = [...FLOORS, ROOF]
export const LEVEL_COUNT = LEVELS.length
/** Where the glass is on the floor at height `y`. */
const glassX = (y: number) => (y >= 2 * FF ? SETBACK : BX1)

const COLS: { x: number; z: number; top: number }[] = []
for (const x of [BX1, -8, BX0]) for (const z of [BZ1, -8, -23, -38, BZ0]) COLS.push({ x, z, top: x === BX1 ? 2 * FF : ROOF })
const COL_SQ: [number, number][] = [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]]
const CORE = { x0: -21, x1: -14, z0: -50, z1: -43, top: ROOF + 5 } // stairs and elevator
const RTU = { x0: -12, x1: -4, z0: -30, z1: -22, h: 4 } // rooftop air handler
const CANOPY = { x1: 15, z0: -13, z1: -1, y: GRADE + 10.5 } // over the front door

const T_OUT = TF + 0.2 // the camera starts to pull back
const OUT_DUR = 3.2
const B0 = TF + 0.3
const SLAB_DUR = 1
const SLAB_START = [B0 + 1.1, B0, B0 + 1.35, B0 + 1.6, B0 + 1.85] // by level: this room's floor spreads out first
const T_COLS = B0 + 0.5
const T_CORE = B0 + 0.9
const T_SITE = B0 + 1
const T_GLASS = B0 + 2.2
const T_TOP = B0 + 2.9
const T_ROOMS = B0 + 3.4
const WALL_DUR = 0.6
const T_LIGHTS = B0 + 4.6

// curtain wall: mullions every 4', nearest the room first -------------------
interface Mullion { x: number; z: number; y0: number; y1: number; start: number }
const MULLIONS: Mullion[] = []
{
  const m: Omit<Mullion, 'start'>[] = []
  for (let z = BZ1 - 4; z > BZ0; z -= 4) {
    m.push({ x: BX1, z, y0: GRADE, y1: 2 * FF })
    m.push({ x: SETBACK, z, y0: 2 * FF, y1: ROOF })
  }
  for (let x = BX1 - 4; x > BX0; x -= 4) m.push({ x, z: BZ1, y0: GRADE, y1: x > SETBACK ? 2 * FF : ROOF })
  m.push({ x: SETBACK, z: BZ0, y0: 2 * FF, y1: ROOF })
  m.sort((a, b) => Math.hypot(a.x - BX1, a.z - BZ1, a.y0) - Math.hypot(b.x - BX1, b.z - BZ1, b.y0))
  m.forEach((mu, k) => MULLIONS.push({ ...mu, start: T_GLASS + k * 0.025 }))
}
// horizontals: storefront head, the spandrel on each upper floor, and level 4's glass line
const TRANSOMS: [V3, V3, V3][] = [] // [corner, along the front, along the side]
for (const y of [GRADE + 9, 2.5, FF + 2.5]) TRANSOMS.push([[BX1, y, BZ1], [BX1, y, BZ0], [BX0, y, BZ1]])
for (const y of [2 * FF, 2 * FF + 2.5]) TRANSOMS.push([[SETBACK, y, BZ1], [SETBACK, y, BZ0], [BX0, y, BZ1]])

// floor plans: offices on the street side, a corridor, offices and the core behind
const H_WALL = 10 // partitions run up to the structure
const CORR = [-13, -8] // corridor between x = -13 and x = -8
const FRONT_BANDS = [BZ1, -6, -18, -30, -42, BZ0] // office dividers along the street side
const BACK_BANDS = [BZ1, -10, -24, -40, BZ0]
const doorIn = (a: number): [number, number] => [a - 5.5, a - 2.5] // door near the top of each office
interface Partition { y: number; x0: number; z0: number; x1: number; z1: number; doors: [number, number][]; start: number }
interface Office {
  y: number
  ceiling: [number, number, number, number] | null // x0, x1, z0, z1 (null: the first room has its own)
  fixtures: [number, number][]
  start: number
  lit: number
  desk?: boolean
}
const PARTS: Partition[] = []
const OFFICES: Office[] = []
FLOORS.forEach((y, li) => {
  const t0 = T_ROOMS + li * 0.3
  const at = (z: number) => t0 + ((BZ1 - z) / 60) * 0.5
  const lit = (z: number) => T_LIGHTS + li * 0.22 + ((BZ1 - z) / 60) * 0.35
  const gx = glassX(y + 1)
  const lobby = y === GRADE // level 1: a lobby across the first two offices
  const here = y === 0 // level 2: the first band is the room that was just built
  // corridor walls, with a door into each office
  const fz = lobby ? -18 : here ? -6 : BZ1
  PARTS.push({ y, x0: CORR[1], z0: fz, x1: CORR[1], z1: BZ0, doors: FRONT_BANDS.slice(0, -1).filter((a) => a <= fz).map(doorIn), start: at(fz) })
  PARTS.push({ y, x0: CORR[0], z0: BZ1, x1: CORR[0], z1: BZ0, doors: BACK_BANDS.slice(0, -1).map(doorIn), start: at(BZ1) })
  // dividers between offices
  for (const z of FRONT_BANDS.slice(1, -1)) if (!(z === -6 && (lobby || here))) PARTS.push({ y, x0: CORR[1], z0: z, x1: gx, z1: z, doors: [], start: at(z) })
  for (const z of BACK_BANDS.slice(1, -1)) PARTS.push({ y, x0: BX0, z0: z, x1: CORR[0], z1: z, doors: [], start: at(z) })
  // offices and their light fixtures
  for (let i = 0; i < FRONT_BANDS.length - 1; i++) {
    const a = FRONT_BANDS[i], b = FRONT_BANDS[i + 1], zm = (a + b) / 2
    if (lobby && i === 1) continue // part of the lobby
    if (here && i === 0) {
      OFFICES.push({ y, ceiling: null, fixtures: [], start: 0, lit: 0 }) // already built and lit
      continue
    }
    if (lobby && i === 0) {
      OFFICES.push({ y, ceiling: [CORR[0], BX1, -18, BZ1], fixtures: [[0, 3], [0, -5], [0, -13]], start: at(a), lit: lit(a), desk: true })
      continue
    }
    const xm = (CORR[1] + gx) / 2
    OFFICES.push({ y, ceiling: [CORR[1], gx, b, a], fixtures: gx - CORR[1] > 12 ? [[xm - 3.5, zm], [xm + 3.5, zm]] : [[xm, zm]], start: at(a), lit: lit(a) })
  }
  for (let i = 0; i < BACK_BANDS.length - 2; i++) {
    const a = BACK_BANDS[i], b = BACK_BANDS[i + 1]
    OFFICES.push({ y, ceiling: [BX0, CORR[0], b, a], fixtures: [[(BX0 + CORR[0]) / 2, (a + b) / 2]], start: at(a), lit: lit(a) })
  }
})
export const OFFICE_COUNT = OFFICES.length
const TB = Math.max(...OFFICES.map((o) => o.lit)) + 0.6 // every office finished and lit
const T_FADE = TB + 2.1 // hold on the finished floors, then fade the interiors away
const FADE_DUR = 1.4
const TD = T_FADE + FADE_DUR // just the building is left

/** Outline of a rectangle at height `y`, starting and ending at the corner nearest the room. */
function ring(y: number, x0 = BX0, x1 = BX1, z0 = BZ0, z1 = BZ1): V3[] {
  return [[x1, y, z1], [x1, y, z0], [x0, y, z0], [x0, y, z1], [x1, y, z1]]
}
/** The 12 edges of a box. */
function boxEdges(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): [V3, V3][] {
  const c = (i: number): V3 => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]
  const e: [V3, V3][] = []
  for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) e.push([c(i), c(i | b)])
  return e
}

// --------------------------------------------------------------- camera ---

const D = 70 // camera distance
const CY = 5.5 // camera target height
const YAW0 = -1.95 // looking into the corner from the open side of the room
const GN = 13 // floor grid lines each way

/**
 * `orbit`: the cursor can turn the camera all the way round, so the drawing is
 * framed to fit at every angle. Without it (touch screens, reduced motion) it
 * only has to fit the gentle sway, and can be drawn larger.
 */
export function createInteriorBuild(cv: HTMLCanvasElement, hud: BuildHud, reduced: boolean, orbit: boolean): InteriorBuild {
  const g = cv.getContext('2d')
  if (!g) return { fit() {}, step() {}, replay() {}, pointer() {} }

  const dust: [number, number, number, number][] = []
  for (let i = 0; i < 120; i++) {
    const a = Math.random() * 6.283
    const r = 4 + Math.random() * 12
    dust.push([Math.cos(a) * r, Math.random() * 14, Math.sin(a) * r, Math.random()])
  }

  let yaw = YAW0, pitch = 0.3, sway = 0, pmx = 0.5, pmy = 0.5
  let cY = 1, sY = 0, cP = 1, sP = 0, fl = D, ox = 0, oy = 0, LW = 1, cw = 0, ch = 0, dpr = 1
  let bt = reduced ? TD + 5 : 0 // build clock
  let lastHud = ''
  const sparks: { x: number; y: number; vx: number; vy: number; g: number; l: number; blue: boolean }[] = []

  // projection --------------------------------------------------------------
  // The camera looks at (TX, TY, TZ) from DC away; fl, ox and oy place that on
  // the canvas. Two framings (the room, the whole building) are worked out in
  // fit(), and the camera moves from one to the other as the building goes up.
  interface Rig { tx: number; ty: number; tz: number; d: number; fl: number; ox: number; oy: number }
  let roomRig: Rig | null = null
  let bldgRig: Rig | null = null
  let TX = 0, TY = CY, TZ = 0, DC = D
  const pt = { x: 0, y: 0, f: 0 }
  function P(x: number, y: number, z: number) {
    const dx = x - TX, dz = z - TZ
    const X = dx * cY - dz * sY
    const Z0 = dx * sY + dz * cY
    const Y0 = y - TY
    const Y = Y0 * cP + Z0 * sP
    const Z = -Y0 * sP + Z0 * cP
    const s = fl / (DC + Z)
    pt.x = ox + X * s
    pt.y = oy - Y * s
    pt.f = clamp(0.62 - (Z0 * cP * D) / (30 * DC)) // 1 = near the viewer
    return pt
  }
  /** 0 while the camera is on the room, 1 once it has pulled back to the whole building. */
  const zoom = () => easeInOut(clamp((bt - T_OUT) / OUT_DUR))

  // line batches by opacity (13 levels) and colour (white / blue) ------------
  const BK: number[][][] = [[], []]
  for (let q = 0; q < 13; q++) {
    BK[0].push([])
    BK[1].push([])
  }
  function S(x1: number, y1: number, x2: number, y2: number, a: number, c: number) {
    const q = Math.round(a * 12)
    if (q > 0) BK[c][q > 12 ? 12 : q].push(x1, y1, x2, y2)
  }
  /** A 3D line, white fading to blue by `hb` (0 = white, 1 = blue). */
  /** Opacity for everything inside the building; 0 once the interiors have faded. */
  let AM = 1
  const interior = () => 1 - easeInOut(clamp((bt - T_FADE) / FADE_DUR))
  function seg(a3: V3, b3: V3, a: number, hb = 0) {
    P(a3[0], a3[1], a3[2])
    const ax = pt.x, ay = pt.y, af = pt.f
    P(b3[0], b3[1], b3[2])
    const k = a * AM * (0.35 + (0.65 * (af + pt.f)) / 2)
    if (hb > 0) S(ax, ay, pt.x, pt.y, k * hb, 1)
    if (hb < 1) S(ax, ay, pt.x, pt.y, k * (1 - hb), 0)
  }
  /** Draw a line from `a3` toward `b3`, `p` of the way. The moving end throws sparks. */
  function grow(a3: V3, b3: V3, p: number, a: number, hb: number, tips: number[] | null) {
    if (p <= 0) return
    const q = Math.min(1, p)
    const e: V3 = [a3[0] + (b3[0] - a3[0]) * q, a3[1] + (b3[1] - a3[1]) * q, a3[2] + (b3[2] - a3[2]) * q]
    seg(a3, e, a, hb)
    if (q < 1 && tips) {
      P(e[0], e[1], e[2])
      tips.push(pt.x, pt.y)
    }
  }
  /** Draw along a path of points, `p` of the way round. */
  function growPath(pts: V3[], p: number, a: number, hb: number, tips: number[] | null) {
    if (p <= 0) return
    const lens = pts.slice(1).map((b, i) => Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1], b[2] - pts[i][2]))
    let rem = Math.min(1, p) * lens.reduce((m, l) => m + l, 0)
    for (let i = 0; i < lens.length && rem > 0; i++) {
      grow(pts[i], pts[i + 1], rem / lens[i], a, hb, tips)
      rem -= lens[i]
    }
  }
  function fillPoly(pts: V3[], style: string, ctx: CanvasRenderingContext2D) {
    ctx.beginPath()
    pts.forEach((p, i) => {
      P(p[0], p[1], p[2])
      if (i) ctx.lineTo(pt.x, pt.y)
      else ctx.moveTo(pt.x, pt.y)
    })
    ctx.closePath()
    ctx.fillStyle = style
    ctx.fill()
  }
  function flush(ctx: CanvasRenderingContext2D) {
    for (let c = 0; c < 2; c++) {
      for (let q = 1; q < 13; q++) {
        const A = BK[c][q]
        if (!A.length) continue
        ctx.beginPath()
        for (let i = 0; i < A.length; i += 4) {
          ctx.moveTo(A[i], A[i + 1])
          ctx.lineTo(A[i + 2], A[i + 3])
        }
        if (c) {
          ctx.lineWidth = 3.5
          ctx.strokeStyle = `rgba(61,107,255,${((q / 12) * 0.22).toFixed(3)})`
          ctx.stroke()
        }
        ctx.lineWidth = LW
        ctx.strokeStyle = c ? `rgba(120,156,255,${(q / 12).toFixed(3)})` : `rgba(255,255,255,${(q / 12).toFixed(3)})`
        ctx.stroke()
        A.length = 0
      }
    }
  }

  /** 0 before `start`, 0..1 while building, 1 after. */
  const prog = (start: number, dur: number) => clamp((bt - start) / dur)
  /** Blue while building, fading back to white over 0.8s once done. */
  const glow = (start: number, dur: number) => (bt < start ? 0 : clamp(1 - (bt - start - dur) / 0.8))

  function fit() {
    const r = cv.getBoundingClientRect()
    dpr = Math.min(2, window.devicePixelRatio || 1)
    cw = r.width
    ch = r.height
    if (!cw || !ch) return
    cv.width = Math.round(cw * dpr)
    cv.height = Math.round(ch * dpr)
    LW = dpr > 1 ? 0.85 : 1
    // the free area: the whole canvas, or (when the readout floats over its
    // top right) whichever is larger of the area below it and the area left of it
    const L = cw * 0.04, R = cw * 0.96, T = ch * 0.05, B = ch * 0.96
    const pr = hud.panel.getBoundingClientRect()
    const panelBottom = pr.bottom - r.top + 16, panelLeft = pr.left - r.left - 16
    const floats = pr.width > 0 && pr.top - r.top < ch * 0.5 && panelLeft > cw * 0.3

    /** Frame a box of the scene so it fits at every angle the camera can turn to. */
    const frame = (tx: number, ty: number, tz: number, d: number, p: number, xs: number[], ys: number[], zs: number[]): Rig => {
      TX = tx; TY = ty; TZ = tz; DC = d; fl = d; ox = 0; oy = 0
      cP = Math.cos(p)
      sP = Math.sin(p)
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
      const yaws = orbit ? Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2) : [YAW0 - 0.35, YAW0, YAW0 + 0.35]
      for (const yw of yaws) {
        cY = Math.cos(yw)
        sY = Math.sin(yw)
        for (const x of xs) for (const z of zs) for (const y of ys) {
          P(x, y, z)
          x0 = Math.min(x0, pt.x); x1 = Math.max(x1, pt.x)
          y0 = Math.min(y0, pt.y); y1 = Math.max(y1, pt.y)
        }
      }
      const fitIn = (l: number, rr: number, t: number) => Math.min((rr - l) / (x1 - x0), (B - t) / (y1 - y0))
      let right = R, top = T
      if (floats) {
        if (fitIn(L, R, panelBottom) >= fitIn(L, panelLeft, T)) top = panelBottom
        else right = panelLeft
      }
      const k = fitIn(L, right, top)
      return { tx, ty, tz, d, fl: d * k, ox: (L + right) / 2 - ((x0 + x1) / 2) * k, oy: (top + B) / 2 - ((y0 + y1) / 2) * k }
    }
    roomRig = frame(0, CY, 0, D, 0.3, [-8, 8], [0, DECK], [-6, 6])
    bldgRig = frame(BCX, (GRADE + CORE.top) / 2, BCZ, D * 3, 0.38, [BX0, CANOPY.x1], [GRADE, CORE.top], [BZ0, BZ1])
    draw()
  }

  function draw() {
    if (!cw || !g) return
    const ctx = g
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, cw, ch)
    const zu = zoom()
    if (roomRig && bldgRig) {
      const a = roomRig, b = bldgRig
      const m = (p: number, q: number) => p + (q - p) * zu
      TX = m(a.tx, b.tx); TY = m(a.ty, b.ty); TZ = m(a.tz, b.tz); DC = m(a.d, b.d)
      fl = m(a.fl, b.fl); ox = m(a.ox, b.ox); oy = m(a.oy, b.oy)
    }
    cY = Math.cos(yaw); sY = Math.sin(yaw); cP = Math.cos(pitch); sP = Math.sin(pitch)
    const tips: number[] = []
    const sanding: V3[] = []

    // floating dust, spreading out to fill the building as the camera pulls back
    ctx.fillStyle = '#fff'
    for (const d of dust) {
      P(d[0] * (1 + 2.4 * zu) + BCX * zu, d[1] * (1 + 2.6 * zu) + GRADE * zu, d[2] * (1 + 2.4 * zu) + BCZ * zu)
      ctx.globalAlpha = 0.05 + 0.22 * pt.f * d[3]
      ctx.fillRect(pt.x, pt.y, 1.3, 1.3)
    }
    // the room itself fades with the other interiors at the end
    const ia = interior()
    AM = ia
    ctx.globalAlpha = ia

    // 0. layout: floor grid spreads out, room outline snapped in blue -------
    const pg = easeOut(clamp(bt / 1.4))
    const reach = pg * 13 + 0.01
    const gridA = 0.2 * (1 - 0.85 * zu) // gives way to the site grid when the building shows
    for (let i = 0; i < GN; i++) {
      for (let j = 0; j < GN; j++) {
        const x = (i - 6) * 2, z = (j - 6) * 2
        if (i < GN - 1 && Math.max(Math.abs(x), Math.abs(x + 2)) <= reach)
          seg([x, 0, z], [x + 2, 0, z], gridA * Math.pow(clamp(1 - Math.hypot(x + 1, z) / 14), 1.6))
        if (j < GN - 1 && Math.max(Math.abs(z), Math.abs(z + 2)) <= reach)
          seg([x, 0, z], [x, 0, z + 2], gridA * Math.pow(clamp(1 - Math.hypot(x, z + 1) / 14), 1.6))
      }
    }
    if (pg > 0) {
      // chalk lines for the room, dashed like the original site boundary
      ctx.setLineDash([3, 5])
      ctx.lineWidth = LW
      ctx.strokeStyle = `rgba(120,156,255,${(0.6 * pg * (1 - zu)).toFixed(3)})` // layout marks go once the building shows
      ctx.beginPath()
      const corners: [number, number][] = [[-8.6, -6.6], [8.8, -6.6], [8.8, 6.6], [-8.6, 6.6]]
      corners.forEach(([x, z], i) => {
        P(x, 0, z)
        if (i) ctx.lineTo(pt.x, pt.y)
        else ctx.moveTo(pt.x, pt.y)
      })
      ctx.closePath()
      ctx.stroke()
      ctx.setLineDash([])
    }
    // the structure above, where the ceiling will hang from
    const deck = 0.14 * easeOut(clamp((bt - 0.4) / 1))
    if (deck > 0) {
      for (const x of [-6, -2, 2, 6]) seg([x, DECK, -6], [x, DECK, 6], deck)
      seg([-8, DECK, -6], [8, DECK, -6], deck)
      seg([-8, DECK, -6], [-8, DECK, 6], deck)
    }

    // 2. drywall coverage, used to dim the framing it hides --------------------
    const landed = SHEETS.map((sh) => easeOut(prog(sh.start, SHEET_DUR)))
    const cover = (w: number, s: number) => {
      let c = 0
      SHEETS.forEach((sh, k) => {
        if (sh.w === w && s >= sh.a - 0.01 && s <= sh.b + 0.01) c = Math.max(c, landed[k])
      })
      return c
    }

    // 1. framing: floor track, ceiling track, then the studs -------------------
    WALLS.forEach((w, wi) => {
      const wallCover = SHEETS.reduce((m, sh, k) => (sh.w === wi ? m + landed[k] : m), 0) / SHEETS.filter((s) => s.w === wi).length
      const dim = 1 - 0.7 * wallCover
      for (const [y, start] of [[0, T_TRACK_F], [H, T_TRACK_C]] as const) {
        const p = easeOut(prog(start, 1))
        if (p <= 0) continue
        const reachS = p * w.len
        const hb = glow(start, 1)
        // the floor track stops at the door
        const runs = y === 0 && hasDoor(wi) ? [[0, DOOR.s0], [DOOR.s1, w.len]] : [[0, w.len]]
        for (const [r0, r1] of runs) {
          if (reachS <= r0) continue
          const e = Math.min(r1, reachS)
          for (const t of [-HALF, HALF]) grow(wp(w, r0, y, t), wp(w, r1, y, t), (e - r0) / (r1 - r0), 0.6 * dim, hb, t > 0 ? tips : null)
        }
      }
    })
    let studsDone = 0
    for (const m of MEMBERS) {
      const p = easeOut(prog(m.start, STUD_DUR))
      if (p <= 0) continue
      if (p >= 1) studsDone++
      const w = WALLS[m.w]
      const hb = glow(m.start, STUD_DUR)
      const dim = 1 - 0.72 * cover(m.w, (m.s0 + m.s1) / 2)
      for (const t of [-HALF, HALF]) {
        if (m.s0 === m.s1) grow(wp(w, m.s0, m.y0, t), wp(w, m.s0, m.y1, t), p, 0.62 * dim, hb, t > 0 ? tips : null)
        else grow(wp(w, m.s0, m.y0, t), wp(w, m.s1, m.y0, t), p, 0.62 * dim, hb, t > 0 ? tips : null)
      }
    }

    // 2. hanging: sheets come in from the room and land on the studs ---------
    let sheetsHung = 0
    SHEETS.forEach((sh, k) => {
      const u = landed[k]
      if (u <= 0) return
      if (u >= 1) sheetsHung++
      const w = WALLS[sh.w]
      const t = FACE + (1 - u) * 2.4
      const lift = (1 - u) * 0.5
      const hb = glow(sh.start, SHEET_DUR)
      const seams = 1 - clamp((bt - SMOOTH[sh.w]) / 0.8) // sheet edges fade once the wall is finished
      const pts = sh.shape.map(([s, y]) => wp(w, s, y + lift, t))
      fillPoly(pts, hb > 0.2 ? `rgba(61,107,255,${(0.07 * Math.min(1, u * 2)).toFixed(3)})` : 'rgba(255,255,255,.028)', ctx)
      const a = 0.7 * Math.min(1, u * 2)
      for (let i = 0; i < pts.length; i++) {
        const s0 = sh.shape[i][0]
        const s1 = sh.shape[(i + 1) % pts.length][0]
        // vertical edges inside the wall are seams between sheets (door jambs are not)
        const seam = s0 === s1 && s0 > 0 && s0 < w.len && !(hasDoor(sh.w) && (s0 === DOOR.s0 || s0 === DOOR.s1))
        seg(pts[i], pts[(i + 1) % pts.length], a * (seam ? seams : 1), hb)
      }
      // screws every 12" or so on each stud the sheet lands on
      const sc = clamp((bt - sh.start - SHEET_DUR) / 0.4) * seams
      if (sc > 0) {
        for (let s = sh.a; s <= sh.b + 0.01; s += OC) {
          for (const y of [0.8, 2.9, 5, 7.1, 9.2]) {
            if (hasDoor(sh.w) && s > DOOR.s0 - 0.1 && s < DOOR.s1 + 0.1 && y < DOOR.h) continue
            seg(wp(w, s - 0.07, y, FACE + 0.01), wp(w, s + 0.07, y, FACE + 0.01), 0.55 * sc, 1 - sc)
          }
        }
      }
    })
    // once a wall is finished it reads as one smooth surface
    WALLS.forEach((w, wi) => {
      const sm = clamp((bt - SMOOTH[wi]) / 0.8)
      if (sm <= 0) return
      fillPoly(sheetShape(wi, 0, w.len).map(([s, y]) => wp(w, s, y, FACE)), `rgba(255,255,255,${(0.04 * sm).toFixed(3)})`, ctx)
    })

    // 3. finishing: tape runs up each joint, mud feathers out, then sanding --
    let jointsDone = 0
    for (const j of JOINTS) {
      const tp = easeOut(prog(j.start, 0.5))
      if (tp <= 0) continue
      if (bt >= j.start + JOINT_DUR) jointsDone++
      // stays bright until its wall is finished, then blends into the smooth wall
      const wallDone = Math.max(...j.w.map((wi) => SMOOTH[wi]))
      const fade = 1 - clamp((bt - wallDone - 0.3) / 0.9)
      if (fade <= 0) continue
      const mud = easeOut(prog(j.start + 0.35, 0.6))
      // tape (or corner bead) along the joint, in solid white
      const pts = j.path.map(([wi, s, y]) => wp(WALLS[wi], s, y, FACE + 0.02))
      const total = pts.length - 1
      for (let i = 0; i < total; i++) grow(pts[i], pts[i + 1], tp * total - i, fade, 0, null)
      // mud: a white band either side, edged like each pass of a wider knife
      if (mud > 0 && !j.bead) {
        const [, s, ya] = j.path[0]
        const yb = j.path[1][2]
        const ym = ya + (yb - ya) * mud
        for (const wi of j.w) {
          const w = WALLS[wi]
          const sides = j.w.length > 1 ? [0.5] : [-0.5, 0.5]
          for (const d of sides)
            fillPoly([wp(w, s, ya, FACE + 0.02), wp(w, s + d, ya, FACE + 0.02), wp(w, s + d, ym, FACE + 0.02), wp(w, s, ym, FACE + 0.02)], `rgba(255,255,255,${(0.1 * fade).toFixed(3)})`, ctx)
        }
        for (const [off, a] of [[0.25, 0.7], [0.5, 0.5]] as const) {
          for (const wi of j.w) {
            const w = WALLS[wi]
            const sides = j.w.length > 1 ? [off] : [-off, off]
            for (const d of sides) grow(wp(w, s + d, ya, FACE + 0.02), wp(w, s + d, yb, FACE + 0.02), mud, a * fade, 0, null)
          }
        }
        if (mud < 1 || bt < j.start + JOINT_DUR) sanding.push(wp(WALLS[j.path[0][0]], s, ya + Math.random() * (yb - ya), FACE + 0.05))
      }
    }

    // 4. ceiling --------------------------------------------------------------
    // wall angle around the room at ceiling height
    const wa = easeOut(prog(T_CEIL, 0.8))
    if (wa > 0) {
      const hb = glow(T_CEIL, 0.8)
      WALLS.forEach((w) => {
        const e = wa * w.len
        for (const [y, t] of [[C + 0.14, FACE], [C, FACE], [C, FACE + 0.14]] as const)
          grow(wp(w, 0, y, t), wp(w, w.len, y, t), e / w.len, 0.7, hb, y === C && t === FACE ? tips : null)
      })
    }
    // hanger wires drop from the structure
    WIRES.forEach(([x, z], k) => {
      const start = T_CEIL + 0.3 + k * 0.05
      const p = easeOut(prog(start, 0.35))
      grow([x, DECK, z], [x, C + 0.05, z], p, 0.4, glow(start, 0.35), null)
    })
    // main runners, then cross tees
    const scanC = scanAt(C)
    MAINS.forEach((z, k) => {
      const start = T_CEIL + 0.7 + k * 0.15
      grow([GRID_X0, C, z], [8, C, z], easeOut(prog(start, 0.8)), 0.72, Math.max(glow(start, 0.8), scanC), tips)
    })
    CROSS4.forEach((x, k) => {
      const start = T_CEIL + 1.2 + k * 0.07
      grow([x, C, GRID_Z0], [x, C, 6], easeOut(prog(start, 0.6)), x === 8 ? 0.45 : 0.6, Math.max(glow(start, 0.6), scanC), null)
    })
    CROSS2.forEach((z, k) => {
      const start = T_CEIL + 1.6 + k * 0.12
      const p = easeOut(prog(start, 0.7))
      if (p <= 0) return
      const front = GRID_X0 + p * (8 - GRID_X0)
      const hb = Math.max(glow(start, 0.7), scanC)
      // in 2' pieces, leaving gaps where the light fixtures go
      for (let x = -8; x < 8; x += 2) {
        const x0 = Math.max(x, GRID_X0)
        if (front <= x0 || inFixture(x + 1, z - 0.5) || inFixture(x + 1, z + 0.5)) continue
        seg([x0, C, z], [Math.min(x + 2, front), C, z], z === 6 ? 0.45 : 0.55, hb)
      }
    })

    // light fixtures, then tiles, tilted in through the grid and laid flat
    const done = bt >= TD
    const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(bt * 2.4))
    for (const f of FIXTURES) {
      const u = easeOut(prog(f.start, TILE_DUR))
      if (u <= 0) continue
      const y = C + (1 - u) * 1.4
      const box: V3[] = [[f.x0, y, f.z0], [f.x1, y, f.z0], [f.x1, y + (1 - u) * 0.8, f.z1], [f.x0, y + (1 - u) * 0.8, f.z1]]
      fillPoly(box, done ? `rgba(61,107,255,${(0.18 * pulse).toFixed(3)})` : 'rgba(61,107,255,.06)', ctx)
      for (let i = 0; i < 4; i++) seg(box[i], box[(i + 1) % 4], 0.85, 1)
      const mx = (f.x0 + f.x1) / 2
      for (const dx of [-0.45, 0.45]) seg([mx + dx, y + (1 - u) * 0.1, f.z0 + 0.3], [mx + dx, y + (1 - u) * 0.7, f.z1 - 0.3], 0.6, 1)
    }
    let tilesSet = 0
    for (const t of TILES) {
      const u = easeOut(prog(t.start, TILE_DUR))
      if (u <= 0) continue
      if (u >= 1) tilesSet++
      const y = C + 0.03 + (1 - u) * 1.4
      const tilt = (1 - u) * 0.9
      const box: V3[] = [[t.x0 + 0.05, y, t.z0 + 0.05], [t.x1 - 0.05, y, t.z0 + 0.05], [t.x1 - 0.05, y + tilt, t.z1 - 0.05], [t.x0 + 0.05, y + tilt, t.z1 - 0.05]]
      const hb = glow(t.start, TILE_DUR)
      fillPoly(box, hb > 0.3 ? 'rgba(61,107,255,.08)' : 'rgba(255,255,255,.03)', ctx)
      const a = 0.5 * (1 - 0.55 * clamp((bt - t.start - TILE_DUR) / 0.8))
      for (let i = 0; i < 4; i++) seg(box[i], box[(i + 1) % 4], a, hb)
    }

    AM = 1
    ctx.globalAlpha = 1

    // 5. the rest of the building ----------------------------------------------
    const bd = bt > B0 - 0.1 ? building(ctx, tips) : { levels: 0, offices: 1 }

    // after the walkthrough, a laser level sweeps up the building every few seconds
    const sy = scanY()
    if (sy > -50) {
      const rg = ring(sy, BX0, glassX(sy))
      for (let i = 0; i < 4; i++) seg(rg[i], rg[i + 1], 0.75, 1)
      if (sy >= 0 && sy <= H && ia > 0) {
        WALLS.forEach((w, wi) => {
          const runs = hasDoor(wi) && sy < DOOR.h ? [[0, DOOR.s0], [DOOR.s1, w.len]] : [[0, w.len]]
          for (const [r0, r1] of runs) seg(wp(w, r0, sy, FACE + 0.03), wp(w, r1, sy, FACE + 0.03), 0.9, 1)
        })
      }
    }

    flush(ctx)

    // sparks where track and runners are being run, sanding dust on the joints
    if (!reduced) {
      for (let i = 0; i < tips.length; i += 2) {
        if (Math.random() < 0.55 && sparks.length < 180)
          sparks.push({ x: tips[i], y: tips[i + 1], vx: (Math.random() - 0.5) * 70, vy: -Math.random() * 50 - 10, g: 170, l: 0.5 + Math.random() * 0.5, blue: true })
      }
      for (const p of sanding) {
        if (Math.random() < 0.7 && sparks.length < 220) {
          P(p[0], p[1], p[2])
          sparks.push({ x: pt.x, y: pt.y, vx: (Math.random() - 0.5) * 24, vy: Math.random() * 14, g: 26, l: 0.5 + Math.random() * 0.6, blue: false })
        }
      }
    }
    for (const s of sparks) {
      ctx.fillStyle = s.blue && s.l > 0.55 ? `rgba(160,185,255,${s.l.toFixed(2)})` : `rgba(255,255,255,${(s.blue ? s.l : s.l * 0.6).toFixed(2)})`
      ctx.fillRect(s.x, s.y, s.blue ? 1.6 : 1.3, s.blue ? 1.6 : 1.3)
    }

    updateHud(studsDone, sheetsHung, jointsDone, tilesSet, bd.levels, bd.offices)
  }

  /** Draw the building around the room. Returns how many levels and offices are done. */
  function building(ctx: CanvasRenderingContext2D, tips: number[]) {
    // site: a grid spreads across the ground, with the property line in blue
    const sp = easeOut(prog(T_SITE, 1.6))
    if (sp > 0) {
      const reachG = sp * 54
      const ga = (x: number, z: number) => {
        const inside = x > BX0 && x < BX1 && z > BZ0 && z < BZ1
        return 0.16 * Math.pow(clamp(1 - Math.hypot((x - BCX) * 1.3, z - BCZ) / 58), 1.4) * (inside ? 0.4 : 1)
      }
      for (let i = -8; i <= 8; i++) {
        for (let j = -12; j <= 12; j++) {
          const x = BCX + i * 4, z = BCZ + j * 4
          if (i < 8 && Math.hypot(x + 2 - BCX, z - BCZ) <= reachG) seg([x, GRADE, z], [x + 4, GRADE, z], ga(x + 2, z))
          if (j < 12 && Math.hypot(x - BCX, z + 2 - BCZ) <= reachG) seg([x, GRADE, z], [x, GRADE, z + 4], ga(x, z + 2))
        }
      }
      ctx.setLineDash([3, 5])
      ctx.lineWidth = LW
      ctx.strokeStyle = `rgba(120,156,255,${(0.5 * sp).toFixed(3)})`
      ctx.beginPath()
      ring(GRADE, BX0 - 8, BX1 + 14, BZ0 - 9, BZ1 + 9).forEach((p, i) => {
        P(p[0], p[1], p[2])
        if (i) ctx.lineTo(pt.x, pt.y)
        else ctx.moveTo(pt.x, pt.y)
      })
      ctx.stroke()
      ctx.setLineDash([])
    }

    // floor plates: this room's floor spreads out from under it, the others run round the edge
    let levels = 0
    LEVELS.forEach((y, li) => {
      const start = SLAB_START[li]
      const p = easeOut(prog(start, SLAB_DUR))
      if (p <= 0) return
      if (bt >= start + SLAB_DUR) levels++
      const hb = Math.max(glow(start, SLAB_DUR), scanAt(y))
      const a = y === ROOF ? 0.5 : 0.42
      // slab thickness below each floor; the roof gets a deeper edge instead
      const edge = (q: V3): V3 => [q[0], y === ROOF ? y + 1.5 : y - 1, q[2]]
      if (y === 0) {
        const m = (q: number, r: number) => q + (r - q) * p
        const pts = ring(0, m(-8.6, BX0), m(8.8, BX1), m(-6.6, BZ0), m(6.6, BZ1))
        fillPoly(pts.slice(0, 4), `rgba(255,255,255,${(0.018 * p).toFixed(3)})`, ctx)
        for (let i = 0; i < 4; i++) {
          seg(pts[i], pts[i + 1], a, hb)
          seg(edge(pts[i]), edge(pts[i + 1]), a * 0.6, hb)
        }
      } else {
        const pts = ring(y)
        growPath(pts, p, a, hb, tips)
        if (y !== GRADE) growPath(pts.map(edge), p, a * 0.6, hb, null)
        if (p >= 1) fillPoly(pts.slice(0, 4), 'rgba(255,255,255,.018)', ctx)
      }
    })

    // columns run down to the ground and up to the roof, nearest the room first
    for (const c of COLS) {
      const start = T_COLS + Math.hypot(c.x, c.z) / 60
      const p = easeOut(prog(start, 0.9))
      if (p <= 0) continue
      const hb = glow(start, 0.9)
      for (const [dx, dz] of COL_SQ) {
        const b: V3 = [c.x + dx, 0, c.z + dz]
        grow(b, [c.x + dx, GRADE, c.z + dz], p, 0.3, hb, null)
        grow(b, [c.x + dx, c.top, c.z + dz], p, 0.3, hb, dx > 0 && dz > 0 ? tips : null)
      }
    }

    // stair and elevator core, rising out of the roof
    const cp = easeOut(prog(T_CORE, 1.4))
    if (cp > 0) {
      const hb = glow(T_CORE, 1.4)
      const { x0, x1, z0, z1, top } = CORE
      for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) grow([x, GRADE, z], [x, top, z], cp, 0.32, hb, null)
      growPath(ring(top, x0, x1, z0, z1), prog(T_CORE + 1.4, 0.5), 0.32, glow(T_CORE + 1.4, 0.5), null)
    }

    // curtain wall: mullions drop down the street sides, then the horizontals run across
    for (const mu of MULLIONS) {
      const p = easeOut(prog(mu.start, 0.5))
      if (p > 0) grow([mu.x, mu.y1, mu.z], [mu.x, mu.y0, mu.z], p, 0.22, glow(mu.start, 0.5), null)
    }
    TRANSOMS.forEach(([c, f, sd], i) => {
      const start = T_GLASS + 0.3 + i * 0.1
      const p = easeOut(prog(start, 0.8))
      if (p <= 0) return
      const hb = Math.max(glow(start, 0.8), scanAt(c[1]))
      grow(c, f, p, 0.22, hb, null)
      grow(c, sd, p, 0.22, hb, null)
    })

    // topping out: glass rail round the terrace, the entrance canopy, the air handler
    const tp = easeOut(prog(T_TOP, 0.9))
    if (tp > 0) {
      const hb = glow(T_TOP, 0.9)
      const ry = 2 * FF + 3.5
      growPath([[SETBACK, ry, BZ1], [BX1, ry, BZ1], [BX1, ry, BZ0], [SETBACK, ry, BZ0]], tp, 0.4, hb, tips)
      for (let z = BZ1; z >= BZ0; z -= 6) grow([BX1, 2 * FF, z], [BX1, ry, z], tp, 0.2, hb, null)
      const { x1, z0, z1, y } = CANOPY
      growPath([[BX1, y, z1], [x1, y, z1], [x1, y, z0], [BX1, y, z0]], tp, 0.45, hb, null)
      growPath([[BX1, y - 0.8, z1], [x1, y - 0.8, z1], [x1, y - 0.8, z0], [BX1, y - 0.8, z0]], tp, 0.3, hb, null)
    }
    const ru = easeOut(prog(T_TOP + 0.4, 0.7))
    if (ru > 0) {
      const y0 = ROOF + 1.5 + (1 - ru) * 6
      const hb = glow(T_TOP + 0.4, 0.7)
      for (const [a3, b3] of boxEdges(RTU.x0, RTU.x1, y0, y0 + RTU.h, RTU.z0, RTU.z1)) seg(a3, b3, 0.42 * Math.min(1, ru * 2), hb)
    }

    // fit-out: every office is finished like the first room (smooth walls, a
    // ceiling grid, lights), held for a moment, then the interiors fade away
    let offices = 0
    const ia = interior()
    if (ia > 0) {
      AM = ia
      ctx.globalAlpha = ia
      for (const w of PARTS) partition(w, ctx)
    }
    for (const o of OFFICES) {
      const on = o.lit ? clamp((bt - o.lit) / 0.4) : 1
      if (on >= 1) offices++
      if (ia <= 0) continue
      const u = easeOut(prog(o.start + 0.3, 0.4))
      if (u <= 0) continue
      // the ceiling grid drops into place, like the tiles did in the first room
      const cu = easeOut(prog(o.start + 0.45, 0.5))
      const y = o.y + C + (1 - cu) * 1.2
      if (o.ceiling && cu > 0) {
        const [x0, x1, z0, z1] = o.ceiling
        const hb = glow(o.start + 0.45, 0.5)
        fillPoly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], `rgba(255,255,255,${(0.03 * cu).toFixed(3)})`, ctx)
        for (let x = Math.ceil(x0 / 2) * 2; x <= x1; x += 2) seg([x, y, z0], [x, y, z1], 0.17 * cu, hb)
        for (let z = Math.ceil(z0 / 2) * 2; z <= z1; z += 2) seg([x0, y, z], [x1, y, z], 0.17 * cu, hb)
        seg([x0, y, z0], [x0, y, z1], 0.3 * cu, hb)
        seg([x1, y, z0], [x1, y, z1], 0.3 * cu, hb)
      }
      for (const [fx, fz] of o.fixtures) {
        const box: V3[] = [[fx - 1, y - 0.02, fz - 2], [fx + 1, y - 0.02, fz - 2], [fx + 1, y - 0.02, fz + 2], [fx - 1, y - 0.02, fz + 2]]
        if (on > 0) fillPoly(box, `rgba(61,107,255,${(0.3 * on).toFixed(3)})`, ctx)
        for (let i = 0; i < 4; i++) seg(box[i], box[(i + 1) % 4], (0.3 + 0.45 * on) * u, on)
      }
      if (o.desk) {
        // reception desk in the lobby
        for (const [a3, b3] of boxEdges(-4, -1, o.y, o.y + 3.5, -10, -3)) seg(a3, b3, 0.3 * u, glow(o.start + 0.3, 0.4))
      }
    }
    AM = 1
    ctx.globalAlpha = 1
    return { levels, offices }
  }

  /** An office partition, rising from the floor, with door frames cut into it. */
  function partition(w: Partition, ctx: CanvasRenderingContext2D) {
    const p = easeOut(prog(w.start, WALL_DUR))
    if (p <= 0) return
    const hb = Math.max(glow(w.start, WALL_DUR), scanAt(w.y + 5) * 0.6)
    const a = 0.24
    const len = Math.hypot(w.x1 - w.x0, w.z1 - w.z0)
    const at = (s: number, y: number): V3 => [w.x0 + ((w.x1 - w.x0) * s) / len, y, w.z0 + ((w.z1 - w.z0) * s) / len]
    const top = w.y + H_WALL * p
    const head = Math.min(top, w.y + 7)
    let s = 0
    for (const [za, zb] of w.doors) {
      // doors are given as z ranges; walls with doors run along z, from z0 down to z1
      const g0 = w.z0 - zb, g1 = w.z0 - za
      seg(at(s, w.y), at(g0, w.y), a, hb)
      seg(at(g0, w.y), at(g0, head), a, hb)
      seg(at(g1, w.y), at(g1, head), a, hb)
      if (top > w.y + 7) seg(at(g0, w.y + 7), at(g1, w.y + 7), a, hb)
      s = g1
    }
    seg(at(s, w.y), at(len, w.y), a, hb)
    seg(at(0, top), at(len, top), a, hb)
    seg(at(0, w.y), at(0, top), a, hb)
    seg(at(len, w.y), at(len, top), a, hb)
    // finished drywall, as on the first room's walls
    fillPoly([at(0, w.y), at(len, w.y), at(len, top), at(0, top)], `rgba(255,255,255,${(0.03 * p).toFixed(3)})`, ctx)
  }

  /** Height of the laser sweep, or -99 when it isn't running. */
  function scanY() {
    if (bt < TD) return -99
    const ph = (bt - TD) % 9
    return ph < 4 ? GRADE - 0.3 + easeInOut(ph / 4) * (ROOF + 1.5 - GRADE + 0.6) : -99
  }
  /** How strongly the sweep lights up things at height `y`. */
  function scanAt(y: number) {
    const sy = scanY()
    return sy > -50 ? clamp(1 - Math.abs(sy - y) / 1.2) : 0
  }

  const pad = (n: number) => String(n).padStart(2, '0')
  function updateHud(studs: number, sheets: number, joints: number, tiles: number, levels: number, offices: number) {
    const phase = bt < T_HANG ? 1 : bt < T_FIN ? 2 : bt < T_CEIL ? 3 : bt < TF ? 4 : 5
    const [label, n, total] =
      phase === 1 ? ['Studs', studs, STUD_COUNT]
      : phase === 2 ? ['Sheets', sheets, SHEET_COUNT]
      : phase === 3 ? ['Joints', joints, JOINT_COUNT]
      : phase === 4 ? ['Tiles', tiles, TILE_COUNT]
      : bt < T_ROOMS ? ['Levels', levels, LEVEL_COUNT]
      : ['Rooms', offices, OFFICE_COUNT]
    const stage =
      bt < T_TRACK_F ? 'Laying out the walls'
      : bt < T_HANG ? 'Framing metal studs'
      : bt < T_FIN ? 'Hanging drywall'
      : bt < T_CEIL ? 'Taping and finishing'
      : bt < T_TILE ? 'Hanging the ceiling grid'
      : bt < TF ? 'Setting ceiling tiles'
      : bt < T_GLASS ? 'Raising the structure'
      : bt < T_TOP ? 'Closing in the facade'
      : bt < T_ROOMS ? 'Topping out'
      : bt < T_LIGHTS ? 'Fitting out the floors'
      : bt < TB ? 'Turning on the lights'
      : bt < T_FADE ? 'Final walkthrough'
      : bt < TD ? 'Handing over'
      : 'Ready for move-in'
    const key = `${phase}|${label}|${n}|${stage}`
    if (key !== lastHud) {
      lastHud = key
      hud.phase.textContent = pad(phase)
      hud.countLabel.textContent = label
      hud.count.textContent = `${pad(n)} / ${pad(total)}`
      hud.stage.textContent = stage
    }
    hud.bar.style.transform = `scaleX(${clamp(bt / TD).toFixed(3)})`
  }

  return {
    fit,
    step(dt) {
      bt += dt * SPEED
      sway += dt
      const k = Math.min(1, dt * 2.5)
      // the cursor turns the camera a full circle across the width of the hero
      const target = YAW0 + 0.3 * Math.sin(sway * 0.16) + (pmx - 0.5) * Math.PI * 2
      yaw += (target - yaw) * k
      pitch += (0.3 + 0.08 * zoom() + (pmy - 0.5) * 0.22 - pitch) * k
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.vy += s.g * dt
        s.l -= dt * (s.blue ? 1.4 : 0.9)
        if (s.l <= 0) sparks.splice(i, 1)
      }
      draw()
    },
    replay() {
      bt = 0
      sparks.length = 0
      draw()
    },
    pointer(x, y) {
      pmx = x
      pmy = y
    },
  }
}
