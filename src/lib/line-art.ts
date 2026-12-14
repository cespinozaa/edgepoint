/**
 * Isometric blueprint drawings for services and projects.
 * Each drawing is built from 3D lines, projected to 2D and turned into SVG paths.
 *
 * Line kinds:
 *   ''  main line      'f' faint line      'h' hidden (dashed) line
 *   'b' blue accent    'd' blue dashed (planned / future work)
 */

export type LineKind = '' | 'f' | 'h' | 'b' | 'd'
export type ArtName = 'gc' | 'db' | 'pre' | 'ti' | 'site' | 'datacenter' | 'pharma' | 'plant' | 'warehouse' | 'shop' | 'lot'

type Vec3 = [number, number, number]

export interface ArtPath {
  d: string
  k: LineKind
  i: number
}
export interface Art {
  viewBox: string
  paths: ArtPath[]
}

class Sketch {
  lines: [Vec3[], LineKind][] = []

  l(points: Vec3[], kind: LineKind = ''): this {
    this.lines.push([points, kind])
    return this
  }

  poly(points: Vec3[], kind: LineKind = ''): this {
    return this.l([...points, points[0]], kind)
  }

  /** A wireframe box. Back edges use `hiddenKind` (pass null to leave them out). */
  box(x: number, y: number, z: number, w: number, h: number, d: number, kind: LineKind = '', hiddenKind: LineKind | null = 'h'): this {
    const v: Vec3[] = [
      [x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d],
      [x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d],
    ]
    const front = [[1, 2], [2, 3], [4, 5], [5, 6], [6, 7], [7, 4], [1, 5], [2, 6], [3, 7]]
    for (const [a, b] of front) this.lines.push([[v[a], v[b]], kind])
    if (hiddenKind) for (const [a, b] of [[0, 1], [0, 3], [0, 4]]) this.lines.push([[v[a], v[b]], hiddenKind])
    return this
  }

  /** A level circle, for fans and the tops of stacks and tanks. */
  ring(cx: number, y: number, cz: number, r: number, kind: LineKind = ''): this {
    return this.l(Array.from({ length: 17 }, (_, i): Vec3 => [cx + r * Math.cos((i * Math.PI) / 8), y, cz + r * Math.sin((i * Math.PI) / 8)]), kind)
  }

  /** An upright cylinder: its top, the near half of its base and its two outline edges. */
  cyl(cx: number, cz: number, r: number, y0: number, y1: number, kind: LineKind = ''): this {
    const at = (a: number, y: number): Vec3 => [cx + r * Math.cos(a), y, cz + r * Math.sin(a)]
    const q = Math.PI / 4
    this.ring(cx, y1, cz, r, kind).l(Array.from({ length: 9 }, (_, i) => at(-q + (i * Math.PI) / 8, y0)), kind)
    return this.l([at(-q, y0), at(-q, y1)], kind).l([at(3 * q, y0), at(3 * q, y1)], kind)
  }
}

const C30 = Math.cos(Math.PI / 6)

function toSvg(sketch: Sketch): Art {
  const project = (p: Vec3): [number, number] => [(p[0] - p[2]) * C30, (p[0] + p[2]) * 0.5 - p[1]]
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
  const projected = sketch.lines.map(([pts, k]) => {
    const q = pts.map((p) => {
      const r = project(p)
      x0 = Math.min(x0, r[0]); x1 = Math.max(x1, r[0])
      y0 = Math.min(y0, r[1]); y1 = Math.max(y1, r[1])
      return r
    })
    return [q, k] as const
  })
  const scale = 360 / Math.max(x1 - x0, y1 - y0)
  const pad = 8
  const fx = (v: number) => ((v - x0) * scale + pad).toFixed(1)
  const fy = (v: number) => ((v - y0) * scale + pad).toFixed(1)
  return {
    viewBox: `0 0 ${Math.ceil((x1 - x0) * scale + 2 * pad)} ${Math.ceil((y1 - y0) * scale + 2 * pad)}`,
    paths: projected.map(([q, k], i) => ({
      d: 'M' + q.map((p) => fx(p[0]) + ' ' + fy(p[1])).join('L'),
      k,
      i,
    })),
  }
}

const DRAWINGS: Record<ArtName, () => Sketch> = {
  // Interior framing: a row of steel studs with a bridging channel run through their knockouts
  gc() {
    const o = new Sketch(), N = 5, S = 3.3, H = 9, D = 1.8, F = 0.55, L = 0.2, T = 0.35
    const xs = Array.from({ length: N }, (_, i) => i * S), x0 = -F - 0.6, x1 = xs[N - 1] + 0.6
    // Bottom track. Its back lip only shows in the gaps between studs
    o.l([[x0, 0, D], [x1, 0, D]]).l([[x0, T, D], [x1, T, D]]).l([[x1, T, 0], [x1, 0, 0], [x1, 0, D], [x1, T, D]]).l([[x0, T, 0], [x0, 0, 0], [x0, 0, D], [x0, T, D]], 'f')
    for (let i = 1; i < N; i++) o.l([[xs[i - 1], T, 0], [xs[i] - D - F, T, 0]], 'f')
    o.l([[xs[N - 1], T, 0], [x1, T, 0]], 'f')
    // C-shaped studs, each with two knockouts. The web's back edge breaks where the channel passes in front of it
    const zc = D / 2, kw = 0.6, kh = 1.1, k1 = 3, k2 = 6.4, ch = 0.55, cw = 0.28, cz = zc - cw / 2
    for (const a of xs) {
      o.l([[a - F, H, L], [a - F, H, 0], [a, H, 0], [a, H, D], [a - F, H, D], [a - F, H, D - L]])
      o.l([[a, T, D], [a, H, D]]).l([[a - F, T, D], [a - F, H, D]]).l([[a - F, T, D - L], [a - F, H, D - L]], 'f')
      o.l([[a, T, 0], [a, k1 - cz - cw, 0]]).l([[a, k1 + ch - cz, 0], [a, H, 0]])
      for (const k of [k1, k2]) o.poly([[a, k, zc - kw / 2], [a, k, zc + kw / 2], [a, k + kh, zc + kw / 2], [a, k + kh, zc - kw / 2]])
    }
    // Bridging channel resting in the lower knockouts, dashed where a stud hides it
    const c0 = -F - 1.4, c1 = xs[N - 1] + 1.4
    for (const [y, z] of [[k1 + ch, cz + cw], [k1 + ch, cz], [k1, cz + cw]]) {
      let from = c0
      for (const a of xs) {
        const hide = a - (D - z + F), show = a - Math.min(zc + kw / 2 - z, k1 + kh - y)
        o.l([[from, y, z], [hide, y, z]], 'b').l([[hide, y, z], [show, y, z]], 'd')
        from = show
      }
      o.l([[from, y, z], [c1, y, z]], 'b')
    }
    for (const x of [c0, c1]) o.l([[x, k1 + ch, cz + cw], [x, k1 + ch, cz], [x, k1, cz], [x, k1, cz + cw]], 'b')
    // Embossed V dimples down each web, skipping the knockouts
    for (const a of xs) for (let y = 0.8; y < H - 0.3; y += 0.55) {
      if ([k1, k2].some((k) => y > k - 0.35 && y < k + kh + 0.1)) continue
      o.l([[a, y + 0.13, zc - 0.15], [a, y, zc], [a, y + 0.28, zc + 0.15]], 'f')
    }
    // Stud spacing dimension
    const dz = D + 1.1
    o.l([[xs[1], 0, dz], [xs[2], 0, dz]], 'f').l([[xs[1], 0, dz - 0.35], [xs[1], 0, dz + 0.35]], 'f').l([[xs[2], 0, dz - 0.35], [xs[2], 0, dz + 0.35]], 'f')
    return o.poly([[-3, 0, -1.5], [x1 + 1.5, 0, -1.5], [x1 + 1.5, 0, D + 2.4], [-3, 0, D + 2.4]], 'h')
  },
  // Exterior framing: slotted steel studs between tracks, with a box header screwed across their face
  db() {
    const o = new Sketch(), N = 4, S = 3.4, H = 10, D = 1.8, F = 0.55, L = 0.2, T = 0.35, U = 0.7, P = Math.PI
    const xs = Array.from({ length: N }, (_, i) => i * S), x0 = -F - 0.6, x1 = xs[N - 1] + 0.6
    // Bottom track (its back lip shows between studs) and a deep-leg top track
    o.l([[x0, 0, D], [x1, 0, D]]).l([[x0, T, D], [x1, T, D]]).l([[x1, T, 0], [x1, 0, 0], [x1, 0, D], [x1, T, D]]).l([[x0, T, 0], [x0, 0, 0], [x0, 0, D], [x0, T, D]], 'f')
    for (let i = 1; i < N; i++) o.l([[xs[i - 1], T, 0], [xs[i] - D - F, T, 0]], 'f')
    o.l([[xs[N - 1], T, 0], [x1, T, 0]], 'f')
    o.l([[x0, H - U, D], [x1, H - U, D], [x1, H, D], [x0, H, D], [x0, H - U, D]]).l([[x0, H, D], [x0, H, 0], [x1, H, 0], [x1, H, D]]).l([[x1, H, 0], [x1, H - U, 0]])
    // Box header in front of the studs, with the seam where its two tracks lap
    const h0 = -F - 0.3, h1 = xs[N - 1] + 0.3, hy = 5.2, hh = 1.4, hz = D + 0.6, sy = hy + hh - 0.28
    // A vertical line on a stud at (x, z), broken where the header or the top track is in front of it
    const up = (x: number, z: number, k: LineKind = '') => {
      const s0 = Math.max(D - z, h0 - x), s1 = Math.min(hz - z, h1 - x)
      const top = x + D - z <= x1 ? H - U - (D - z) : Math.min(H - 0.25, H - (x1 - x))
      if (s0 > s1) o.l([[x, T, z], [x, top, z]], k)
      else o.l([[x, T, z], [x, hy - s1, z]], k).l([[x, hy + hh - s0, z], [x, top, z]], k)
    }
    // A slotted knockout in a stud's web
    const slot = (a: number, y0: number, y1: number) => {
      const pts: Vec3[] = []
      for (const [y, t0] of [[y1 - 0.24, 0], [y0 + 0.24, P]]) for (let i = 0; i <= 8; i++) {
        const t = t0 + (i / 8) * P
        pts.push([a, y + 0.24 * Math.sin(t), D / 2 + 0.24 * Math.cos(t)])
      }
      o.poly(pts)
    }
    for (const a of xs) {
      up(a, D); up(a, 0); up(a - F, D); up(a - F, D - L, 'f')
      slot(a, 1.6, 3); slot(a, 7, 8.1)
    }
    o.l([[h0, hy + hh, hz], [h1, hy + hh, hz], [h1, hy, hz], [h0, hy, hz], [h0, hy + hh, hz], [h0, hy + hh, D], [h1, hy + hh, D], [h1, hy, D], [h1, hy, hz]], 'b').l([[h1, hy + hh, D], [h1, hy + hh, hz]], 'b').l([[h0, sy, hz], [h1, sy, hz]], 'b')
    for (const a of xs) o.l(Array.from({ length: 13 }, (_, i): Vec3 => [a - F / 2 + 0.1 * Math.cos((i * P) / 6), sy - 0.22 + 0.1 * Math.sin((i * P) / 6), hz]), 'f')
    return o.poly([[-3, 0, -1.5], [x1 + 1.5, 0, -1.5], [x1 + 1.5, 0, D + 2.4], [-3, 0, D + 2.4]], 'h')
  },
  // Interior finishing: an arched opening trimmed with flexible corner bead, with screws in the soffit
  pre() {
    const o = new Sketch(), W = 7.6, H = 6.8, t = 1.6, R = 2.5, cx = W / 2, sy = 3.2, f = 0.5, P = Math.PI
    const xL = cx - R, xR = cx + R
    const at = (r: number, a: number, z: number): Vec3 => [cx + r * Math.cos(a), sy + r * Math.sin(a), z]
    const arc = (r: number, z: number, a0: number, a1: number): Vec3[] => {
      const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 0.08))
      return Array.from({ length: n + 1 }, (_, i) => at(r, a0 + ((a1 - a0) * i) / n, z))
    }
    // How far over the arch a line on the soffit, d behind the front face, stays in view
    const seen = (d: number) => (3 * P) / 4 + Math.asin(d / R / Math.SQRT2)
    const screw = (c: Vec3, u: Vec3, v: Vec3) => {
      const pts: Vec3[] = []
      for (let i = 0; i <= 12; i++) {
        const cs = 0.12 * Math.cos((i * P) / 6), sn = 0.12 * Math.sin((i * P) / 6)
        pts.push([c[0] + cs * u[0] + sn * v[0], c[1] + cs * u[1] + sn * v[1], c[2] + cs * u[2] + sn * v[2]])
      }
      o.l(pts, 'f')
    }
    // Wall
    o.l([[xL, 0, t], [0, 0, t], [0, H, t], [W, H, t], [W, 0, t], [xR, 0, t]])
    o.l([[0, H, t], [0, H, 0], [W, H, 0], [W, H, t]]).l([[W, H, 0], [W, 0, 0], [W, 0, t]])
    o.l([[0, 0, 0], [0, H, 0]], 'h').l([[0, 0, 0], [0, 0, t]], 'h').l([[0, 0, 0], [xL, 0, 0]], 'h').l([[xR, 0, 0], [W, 0, 0]], 'h')
    o.l([[xL, 0, 0], [xL, 0, t]]).l([[xR, 0, 0], [xR, 0, t]], 'h')
    // Back edge of the opening, seen along the left jamb and the foot of the arch
    o.l([[xL, 0, 0], ...arc(R, 0, P, seen(t))]).l([...arc(R, 0, seen(t), 0), [xR, 0, 0]], 'h').l([[xL, sy, 0], [xL, sy, t]], 'f')
    // Corner bead: nose, notched face flange, soffit flange and rows of perforations
    o.l([[xL, 0, t], ...arc(R, t, P, 0), [xR, 0, t]], 'b').l([[xL - f, 0, t], ...arc(R + f, t, P, 0), [xR + f, 0, t]], 'b')
    for (let i = 1; i < 16; i++) o.l([at(R + f, P - (i * P) / 16, t), at(R + f * 0.55, P - (i * P) / 16, t)], 'b')
    o.l([[xL, 0, t - f], ...arc(R, t - f, P, seen(f))], 'b')
    o.l([[xL - 0.14, 0.3, t], ...arc(R + 0.14, t, P, 0), [xR + 0.14, 0.3, t]], 'd').l([[xL, 0.3, t - 0.14], ...arc(R, t - 0.14, P, seen(0.14))], 'd')
    // Screws down the middle of the soffit
    for (const y of [0.8, 2]) screw([xL, y, t / 2], [0, 1, 0], [0, 0, 1])
    for (const a of [P - 0.15, P - 0.45]) screw(at(R, a, t / 2), [-Math.sin(a), Math.cos(a), 0], [0, 0, 1])
    // Radius
    o.l([[cx - 0.2, sy, t], [cx + 0.2, sy, t]], 'f').l([[cx, sy - 0.2, t], [cx, sy + 0.2, t]], 'f').l([[cx, sy, t], at(R, P / 4, t)], 'f')
    return o.poly([[-1.2, 0, -1.2], [W + 1.2, 0, -1.2], [W + 1.2, 0, t + 1.6], [-1.2, 0, t + 1.6]], 'h')
  },
  // Exterior finishing: metal lath and a two-bead expansion joint, with stucco coats stepped back below it
  ti() {
    const o = new Sketch(), W = 10, H = 8, J = 4.4, d = 0.5, g = 0.6, P = Math.PI
    // Scratch, brown and finish coats below the joint. Each ends at a slanted edge, given by its x at the top and bottom
    const top = J - 0.1, zc = [0.2, 0.4, g], coats = [[5.2, 6.2], [3.8, 4.8], [2.4, 3.4]]
    const edgeX = (i: number, y: number) => coats[i][1] + ((coats[i][0] - coats[i][1]) * y) / top
    // Draws only the parts of a line on the face that lie right of the scratch coat, where the lath is still bare
    const bare = (pts: Vec3[], k: LineKind) => {
      const f = (p: Vec3) => p[0] - edgeX(0, p[1])
      let cur: Vec3[] = []
      pts.forEach((p, i) => {
        const q = pts[i - 1]
        if (i > 0 && (f(q) < 0) !== (f(p) < 0)) {
          const t = f(q) / (f(q) - f(p))
          cur.push([q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t, p[2]])
          if (f(p) < 0) {
            o.l(cur, k)
            cur = []
          }
        }
        if (f(p) >= 0) cur.push(p)
      })
      if (cur.length > 1) o.l(cur, k)
    }
    // Expanded metal lath: rows of zigzag strands that meet their neighbours to form diamonds
    const lath = (y0: number, y1: number, clip: boolean) => {
      for (let k = 0, y = y0; y + 0.4 <= y1; k++, y += 0.4) {
        const pts = Array.from({ length: 41 }, (_, j): Vec3 => [j * 0.25, y + ((j + k) % 2) * 0.4, 0])
        if (clip) bare(pts, 'f')
        else o.l(pts, 'f')
      }
    }
    lath(J + 0.95, H - 0.05, false)
    lath(0.05, J - 0.95, true)
    // Wall face and the backing behind it
    o.l([[0, J + 0.1, 0], [0, H, 0], [W, H, 0], [W, 0, 0], [coats[0][1], 0, 0]])
    o.l([[0, H, 0], [0, H, -d], [W, H, -d], [W, H, 0]]).l([[W, H, -d], [W, 0, -d], [W, 0, 0]])
    // Coats: the bottom outline steps back at each edge, and the scratch coat shows its scoring
    const foot: Vec3[] = [[0, top, g], [0, 0, g]]
    for (let i = 2; i >= 0; i--) foot.push([coats[i][1], 0, zc[i]], [coats[i][1], 0, i ? zc[i - 1] : 0])
    o.l(foot)
    coats.forEach(([xt, xb], i) => o.l([[xt, top, zc[i]], [xb, 0, zc[i]]]).l([[xt, top, i ? zc[i - 1] : 0], [xb, 0, i ? zc[i - 1] : 0]], 'f'))
    for (let y = 0.45; y < top - 0.2; y += 0.5) o.l([[edgeX(1, y) + 0.2, y, zc[0]], [edgeX(0, y) - 0.15, y, zc[0]]], 'f')
    // Expansion joint: two casing beads back to back, their perforated flanges screwed through the lath
    for (const s of [1, -1]) {
      const y0 = J + s * 0.1, y2 = J + s * 0.9
      for (const pts of [[[0, y2, 0], [W, y2, 0]], Array.from({ length: 41 }, (_, i): Vec3 => [i * 0.25, i % 2 ? y0 + s * 0.18 : y2 - s * 0.1, 0])] as Vec3[][]) {
        if (s > 0) o.l(pts, 'b')
        else bare(pts, 'b')
      }
      o.l([[0, y0, g], [W, y0, g]], 'b').l([[W, y2, 0], [W, y0, 0], [W, y0, g]], 'b')
      if (s > 0) o.l([[0, y0, 0], [W, y0, 0]], 'b')
      for (let x = s > 0 ? 1.4 : 2.6; x < W; x += 2.4) {
        if (s > 0 || x > edgeX(0, J - 0.5) + 0.2) o.l(Array.from({ length: 13 }, (_, i): Vec3 => [x + 0.1 * Math.cos((i * P) / 6), J + s * 0.5 + 0.1 * Math.sin((i * P) / 6), 0]), 'f')
      }
    }
    return o.poly([[-1, 0, -1.5], [W + 1, 0, -1.5], [W + 1, 0, g + 1.8], [-1, 0, g + 1.8]], 'h')
  },
  // Site work and concrete: graded terrain around a foundation with piles
  site() {
    const o = new Sketch(), S = 10
    const height = (x: number, z: number) => {
      const dx = Math.max(0, Math.abs(x - 5) - 2.2), dz = Math.max(0, Math.abs(z - 5) - 2.2)
      const m = Math.min(1, Math.hypot(dx, dz) / 1.6)
      return m * (1.1 * Math.sin(x * 0.62 + 0.4) * Math.cos(z * 0.5 - 0.3) + 0.45 * Math.sin(z * 0.95 + x * 0.2))
    }
    for (let i = 0; i <= S; i++) {
      const a: Vec3[] = [], b: Vec3[] = []
      for (let j = 0; j <= S; j += 0.25) {
        a.push([j, height(j, i), i])
        b.push([i, height(i, j), j])
      }
      o.l(a, i % 2 ? 'f' : '').l(b, i % 2 ? 'f' : '')
    }
    o.poly([[2.8, 0, 2.8], [7.2, 0, 2.8], [7.2, 0, 7.2], [2.8, 0, 7.2]], 'b')
    for (const x of [2.8, 5, 7.2]) for (const z of [2.8, 5, 7.2]) o.l([[x, 0, z], [x, -1.6, z]], 'h')
    return o
  },
  // Project: data center, a windowless hall with rows of rooftop chillers and generators in the yard
  datacenter() {
    const o = new Sketch().box(0, 0, 0, 10, 3, 6)
    for (let x = 1; x < 10; x++) o.l([[x, 0, 6], [x, 3, 6]], 'f')
    for (let z = 1; z < 6; z++) o.l([[10, 0, z], [10, 3, z]], 'f')
    for (const z of [1, 3.6]) {
      o.box(1.4, 3, z, 7.2, 0.6, 1.3, '', null)
      for (let x = 2.2; x < 8.6; x += 1.4) o.ring(x, 3.6, z + 0.65, 0.45, 'b')
    }
    for (const z of [0.3, 2.3, 4.3]) o.box(11.2, 0, z, 2.8, 1.4, 1.3, '', null)
    return o.poly([[-1.5, 0, -1.5], [15.5, 0, -1.5], [15.5, 0, 7.5], [-1.5, 0, 7.5]], 'h')
  },
  // Project: pharmaceutical, a two-storey lab building with ribbon windows, a mechanical penthouse and exhaust stacks
  pharma() {
    const o = new Sketch().box(0, 0, 0, 9, 5, 5)
    o.l([[0, 2.5, 5], [9, 2.5, 5], [9, 2.5, 0]], 'f')
    for (const y of [0.9, 3.4]) {
      o.poly([[0.6, y, 5], [8.4, y, 5], [8.4, y + 1, 5], [0.6, y + 1, 5]]).poly([[9, y, 0.6], [9, y, 4.4], [9, y + 1, 4.4], [9, y + 1, 0.6]])
      for (let x = 1.9; x < 8.4; x += 1.3) o.l([[x, y, 5], [x, y + 1, 5]], 'f')
      for (let z = 1.9; z < 4.4; z += 1.3) o.l([[9, y, z], [9, y + 1, z]], 'f')
    }
    o.box(0.8, 5, 0.8, 4.4, 1.2, 3, '', null)
    for (const x of [6.3, 7.3, 8.3]) o.cyl(x, 2.4, 0.3, 5, 7.8, 'b')
    return o.poly([[-1.5, 0, -1.5], [10.5, 0, -1.5], [10.5, 0, 7], [-1.5, 0, 7]], 'h')
  },
  // Project: manufacturing, a sawtooth-roof plant with glazed roof lights, a roll-up door, a stack and a silo
  plant() {
    const o = new Sketch(), L = 10, D = 6, H = 3, R = 2.2, T = 2.5
    const roof = (z: number) => {
      const p: Vec3[] = [[0, H, z]]
      for (let x = T; x < L; x += T) p.push([x, H + R, z], [x, H, z])
      p.push([L, H + R, z])
      return p
    }
    o.l([[0, 0, D], ...roof(D), [L, 0, D], [0, 0, D]]).l(roof(0)).l([[0, H, 0], [0, H, D]])
    o.l([[L, H + R, 0], [L, 0, 0], [L, 0, D]]).l([[L, H + R, 0], [L, H + R, D]])
    o.l([[0, 0, 0], [0, H, 0]], 'h').l([[0, 0, 0], [L, 0, 0]], 'h').l([[0, 0, 0], [0, 0, D]], 'h')
    for (let x = T; x < L; x += T) {
      o.poly([[x, H, 0], [x, H, D], [x, H + R, D], [x, H + R, 0]], 'b')
      for (let z = 1.2; z < D; z += 1.2) o.l([[x, H, z], [x, H + R, z]], 'b')
    }
    o.l([[L, 0, 1.5], [L, 2.2, 1.5], [L, 2.2, 3.5], [L, 0, 3.5]], 'f')
    return o.cyl(L + 1, -2.5, 0.35, 0, 9).cyl(L + 2.2, 1.2, 1, 0, 5.5).poly([[-1.5, 0, -3.5], [L + 4, 0, -3.5], [L + 4, 0, D + 1.5], [-1.5, 0, D + 1.5]], 'h')
  },
  // Project: distribution, a long, low warehouse with dock doors, trailers backed up to three of them and roof skylights
  warehouse() {
    const L = 14, D = 7, H = 3.2, o = new Sketch().box(0, 0, 0, L, H, D)
    for (let i = 0; i < 8; i++) {
      const x = 1.2 + i * 1.6
      if ([1, 2, 5].includes(i)) o.box(x - 0.1, 0.4, D + 0.3, 1.2, 2.3, 5.2, '', null).l([[x, 2.3, D], [x + 1, 2.3, D]], 'b')
      else o.poly([[x, 0.5, D], [x + 1, 0.5, D], [x + 1, 2.3, D], [x, 2.3, D]], 'b')
    }
    for (let x = 2; x < L - 1; x += 2.5) o.poly([[x, H, 2.5], [x + 1.2, H, 2.5], [x + 1.2, H, 4.5], [x, H, 4.5]], 'f')
    return o.poly([[-1.5, 0, -1.5], [L + 1.5, 0, -1.5], [L + 1.5, 0, D + 7], [-1.5, 0, D + 7]], 'h')
  },
  // Project: small retail, a storefront with a sign band on its parapet, an awning and a rooftop unit
  shop() {
    const o = new Sketch(), W = 7, D = 4.5, H = 3.2, P = 0.7, t = 0.25
    o.poly([[0, 0, D], [0, H + P, D], [W, H + P, D], [W, 0, D]]).l([[0, H + P, D], [0, H + P, D - t], [W, H + P, D - t], [W, H + P, D]])
    o.l([[W, H + P, D - t], [W, H, D - t], [W, H, 0], [W, 0, 0], [W, 0, D]]).l([[W, H, D - t], [0, H, D - t], [0, H, 0], [W, H, 0]])
    o.l([[0, 0, 0], [0, H, 0]], 'h').l([[0, 0, 0], [W, 0, 0]], 'h').l([[0, 0, 0], [0, 0, D]], 'h')
    o.poly([[0.6, 2.7, D], [W - 0.6, 2.7, D], [W - 0.6, H + 0.4, D], [0.6, H + 0.4, D]], 'f')
    o.poly([[0.5, 0, D], [W - 0.5, 0, D], [W - 0.5, 2.1, D], [0.5, 2.1, D]], 'b')
    for (const x of [1.9, 3.1, 4.1, 5.4]) o.l([[x, 0, D], [x, 2.1, D]], 'b')
    o.l([[0.3, 2.45, D], [0.3, 2.15, D + 1], [W - 0.3, 2.15, D + 1], [W - 0.3, 2.45, D]])
    o.poly([[W, 0.8, 1], [W, 0.8, 3.5], [W, 2.1, 3.5], [W, 2.1, 1]], 'f').box(1.2, H, 1, 1.6, 0.7, 1.4, 'f', null)
    return o.l([[-1, 0, D + 2.2], [W + 1, 0, D + 2.2]], 'f').poly([[-1.5, 0, -1.5], [W + 1.5, 0, -1.5], [W + 1.5, 0, D + 3.5], [-1.5, 0, D + 3.5]], 'h')
  },
  // Next project: an empty lot, surveyed and staked out, with the dashed footprint of a building still to come
  lot() {
    const o = new Sketch(), W = 12, D = 8, [x0, x1, z0, z1] = [4, 10, 1.5, 5.5]
    // property line, a faint survey grid and dimension lines
    o.poly([[0, 0, 0], [W, 0, 0], [W, 0, D], [0, 0, D]])
    for (let x = 2; x < W; x += 2) o.l([[x, 0, 0], [x, 0, D]], 'f')
    for (let z = 2; z < D; z += 2) o.l([[0, 0, z], [W, 0, z]], 'f')
    o.l([[0, 0, D + 1], [W, 0, D + 1]], 'f').l([[W + 1, 0, 0], [W + 1, 0, D]], 'f')
    for (const x of [0, W]) o.l([[x, 0, D + 0.6], [x, 0, D + 1.4]], 'f')
    for (const z of [0, D]) o.l([[W + 0.6, 0, z], [W + 1.4, 0, z]], 'f')
    // survey flags on the lot corners
    for (const [x, z] of [[0, 0], [W, 0], [W, D], [0, D]] as const) o.l([[x, 0, z], [x, 1.9, z]]).poly([[x, 1.9, z], [x + 0.75, 1.65, z], [x, 1.4, z]], 'b')
    // the building to come: a dashed footprint, stakes on its corners and a faint volume above
    o.poly([[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], 'd')
    for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as const) o.l([[x, 0, z], [x, 0.7, z]])
    o.box(x0, 0, z0, x1 - x0, 3.6, z1 - z0, 'h', null)
    // a surveyor's level on its tripod, sighting the nearest corner stake
    const [tx, tz, th] = [2.2, 6.3, 1.9]
    for (const [x, z] of [[1.55, 5.8], [2.95, 5.95], [2.1, 7.1]] as const) o.l([[tx, th, tz], [x, 0, z]])
    o.box(tx - 0.3, th, tz - 0.25, 0.6, 0.45, 0.5, '', null)
    return o.l([[tx, th + 0.22, tz], [x0, 0.7, z1]], 'h')
  },
}

const cache = new Map<ArtName, Art>()

export function getArt(name: ArtName): Art {
  let art = cache.get(name)
  if (!art) {
    art = toSvg(DRAWINGS[name]())
    cache.set(name, art)
  }
  return art
}
