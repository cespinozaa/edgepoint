/**
 * Isometric blueprint drawings for services, projects and the contact plot.
 * Each drawing is built from 3D lines, projected to 2D and turned into SVG paths.
 *
 * Line kinds:
 *   ''  main line      'f' faint line      'h' hidden (dashed) line
 *   'b' blue accent    'd' blue dashed (planned / future work)
 */

export type LineKind = '' | 'f' | 'h' | 'b' | 'd'
export type ArtName = 'gc' | 'db' | 'pre' | 'ti' | 'site' | 'office' | 'house' | 'retail' | 'plot'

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
  // General contracting: a building under construction with a tower crane
  gc() {
    const o = new Sketch().box(0, 0, 0, 4, 9, 4)
    for (let y = 1; y < 9; y++) o.l([[4, y, 0], [4, y, 4]], 'f').l([[0, y, 4], [4, y, 4]], 'f')
    for (let i = 1; i < 4; i++) o.l([[4, 0, i], [4, 9, i]], 'f').l([[i, 0, 4], [i, 9, 4]], 'f')
    o.box(4.8, 0, 1.2, 3, 3, 2.8)
    const cx = 7.4, cz = -2.4, t = 12.5
    o.l([[cx, 0, cz], [cx, t, cz]]).l([[cx + 0.6, 0, cz], [cx + 0.6, t, cz]])
    for (let y = 0; y < t - 0.1; y++) o.l([[cx, y, cz], [cx + 0.6, y + 1, cz]], 'f')
    o.l([[cx + 0.3, t, cz], [cx + 0.3, t + 2, cz]]).l([[cx + 4, t, cz], [cx - 8, t, cz]]).l([[cx + 4, t + 0.5, cz], [cx - 8, t + 0.5, cz]], 'f')
    o.l([[cx + 0.3, t + 2, cz], [cx - 8, t + 0.5, cz]], 'f').l([[cx + 0.3, t + 2, cz], [cx + 4, t + 0.5, cz]], 'f').box(cx + 2.8, t - 1, cz - 0.3, 1.2, 1, 0.6, 'f', null)
    o.l([[cx - 5.5, t, cz], [cx - 5.5, 9.8, cz]], 'b').l([[cx - 5.9, 9.8, cz], [cx - 5.1, 9.8, cz]], 'b')
    return o.poly([[-2, 0, -3.5], [11, 0, -3.5], [11, 0, 7], [-2, 0, 7]], 'h')
  },
  // Design-build: a floor plan drawn under a lifted roof, with dimension lines
  db() {
    const o = new Sketch().box(0, 0, 0, 9, 3.2, 7, '', 'h').box(-0.4, 3.2, -0.4, 9.8, 0.3, 7.8, 'f', null)
    o.poly([[0, 0, 0], [9, 0, 0], [9, 0, 7], [0, 0, 7]], 'b').l([[4, 0, 0], [4, 0, 3]], 'b').l([[4, 0, 4.2], [4, 0, 7]], 'b').l([[4, 0, 4.2], [9, 0, 4.2]], 'b').l([[0, 0, 4.6], [2.4, 0, 4.6]], 'b')
    const arc: Vec3[] = []
    for (let a = 0; a <= 10; a++) {
      const t = (a / 10) * (Math.PI / 2)
      arc.push([4 + Math.sin(t) * 1.2, 0, 3 + Math.cos(t) * 1.2])
    }
    o.l(arc, 'b').l([[4, 0, 3], [5.2, 0, 3]], 'b')
    return o.l([[0, 0, 8.4], [9, 0, 8.4]], 'f').l([[0, 0, 8], [0, 0, 8.8]], 'f').l([[9, 0, 8], [9, 0, 8.8]], 'f').l([[10.4, 0, 0], [10.4, 0, 7]], 'f').l([[10, 0, 0], [10.8, 0, 0]], 'f').l([[10, 0, 7], [10.8, 0, 7]], 'f')
  },
  // Pre-construction: stacked slabs with a measured height
  pre() {
    const o = new Sketch()
    for (let i = 0; i < 4; i++) o.box(0, i * 2.4, 0, 7, 0.25, 7, i === 3 ? 'b' : '')
    for (const [x, z] of [[0, 0], [7, 0], [7, 7], [0, 7]]) o.l([[x, 0.25, z], [x, 7.2, z]], 'h')
    for (let i = 1; i < 4; i++) o.l([[i * 1.75, 7.45, 0], [i * 1.75, 7.45, 7]], 'f').l([[0, 7.45, i * 1.75], [7, 7.45, i * 1.75]], 'f')
    o.l([[8.4, 0, 7], [8.4, 7.45, 7]], 'f')
    for (let i = 0; i < 4; i++) o.l([[8.1, i * 2.4 + 0.12, 7], [8.7, i * 2.4 + 0.12, 7]], 'f')
    return o
  },
  // Interiors and renovation: a room with a tiled floor, window, door and furniture
  ti() {
    const o = new Sketch(), S = 9, H = 4
    o.poly([[0, 0, 0], [S, 0, 0], [S, 0, S], [0, 0, S]])
    for (let i = 1.5; i < S; i += 1.5) o.l([[i, 0, 0], [i, 0, S]], 'f').l([[0, 0, i], [S, 0, i]], 'f')
    o.l([[0, 0, 0], [0, H, 0], [S, H, 0], [S, 0, 0]]).l([[0, H, 0], [0, H, S], [0, 0, S]])
    o.poly([[4.8, 1.2, 0], [8, 1.2, 0], [8, 3.2, 0], [4.8, 3.2, 0]], 'b').l([[6.4, 1.2, 0], [6.4, 3.2, 0]], 'b').l([[0, 0, 5.6], [0, 2.6, 5.6], [0, 2.6, 7.2], [0, 0, 7.2]], 'b')
    return o.box(3.6, 0, 0, 0.25, 3.1, 4.4).box(1, 0, 5.2, 2.8, 1, 1.3).box(6, 0, 6.6, 2.2, 2.2, 0.8)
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
  // Project: commercial office with curtain wall and rooftop units
  office() {
    const o = new Sketch().box(0, 0, 0, 8, 6, 5)
    for (const y of [1.5, 3, 4.5]) o.l([[8, y, 0], [8, y, 5]]).l([[0, y, 5], [8, y, 5]])
    for (let x = 1; x < 8; x++) o.l([[x, 0, 5], [x, 6, 5]], 'f')
    for (let z = 1; z < 5; z++) o.l([[8, 0, z], [8, 6, z]], 'f')
    return o.box(1.2, 6, 1, 2.2, 0.8, 1.6, 'f', null).box(4.5, 6, 0.8, 1.4, 0.5, 1.2, 'f', null).l([[3, 2.2, 5], [3, 2.2, 6.3], [5.5, 2.2, 6.3], [5.5, 2.2, 5]], 'b').poly([[-1.5, 0, -1.5], [10.5, 0, -1.5], [10.5, 0, 8], [-1.5, 0, 8]], 'h')
  },
  // Project: house with a cantilevered upper level (still being built, so dashed)
  house() {
    const o = new Sketch().box(0, 0, 0, 6, 2.6, 4.4).box(2.4, 2.6, -0.6, 6.4, 2.4, 4.4, 'd', 'h')
    o.poly([[0.8, 0.3, 4.4], [4.6, 0.3, 4.4], [4.6, 2.2, 4.4], [0.8, 2.2, 4.4]], 'f')
    for (let x = 1.75; x < 4.6; x += 0.95) o.l([[x, 0.3, 4.4], [x, 2.2, 4.4]], 'f')
    for (const z of [-0.6, 1.6, 3.8]) o.l([[8.8, 0, z], [8.8, 2.6, z]], 'h')
    return o.poly([[-1.5, 0, -2], [10.5, 0, -2], [10.5, 0, 6.5], [-1.5, 0, 6.5]], 'h')
  },
  // Contact: an empty lot with its boundary staked out
  plot() {
    const o = new Sketch()
    for (let x = 0; x <= 12; x += 1.5) o.l([[x, 0, 0], [x, 0, 9]], 'f')
    for (let z = 0; z <= 9; z += 1.5) o.l([[0, 0, z], [12, 0, z]], 'f')
    o.poly([[2, 0, 1.5], [10.5, 0, 1.5], [10.5, 0, 7.5], [2, 0, 7.5]], 'd')
    for (const [x, z] of [[2, 1.5], [10.5, 1.5], [10.5, 7.5], [2, 7.5]]) o.l([[x, 0, z], [x, 1.4, z]], 'b')
    return o.l([[2, 0, 8.8], [10.5, 0, 8.8]], 'f').l([[2, 0, 8.4], [2, 0, 9.2]], 'f').l([[10.5, 0, 8.4], [10.5, 0, 9.2]], 'f')
  },
  // Project: retail shell, not started yet (all dashed)
  retail() {
    const o = new Sketch()
    for (let x = 0; x <= 14; x += 2) o.l([[x, 0, 0], [x, 0, 9]], 'f')
    for (let z = 0; z <= 9; z += 1.5) o.l([[0, 0, z], [14, 0, z]], 'f')
    o.box(1.5, 0, 1.5, 11, 3.4, 5.5, 'd', 'h')
    for (let x = 2.6; x < 12.5; x += 1.1) o.l([[x, 0, 7], [x, 2.6, 7]], 'd')
    return o.l([[1.5, 2.6, 7], [12.5, 2.6, 7]], 'd').l([[1.5, 3.9, 7], [12.5, 3.9, 7], [12.5, 3.9, 1.5]], 'd')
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
