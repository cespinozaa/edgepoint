/**
 * Hero drawing: a twisting wireframe tower that builds itself floor by floor,
 * with a climbing tower crane, a survey grid and a live readout.
 * Plain canvas 2D, ported from the v1 prototype.
 */
import { clamp, easeInOut, easeOut } from '@/lib/math'

export interface TowerHud {
  level: HTMLElement
  elevation: HTMLElement
  stage: HTMLElement
  bar: HTMLElement
}

export interface Tower {
  /** Re-measure the canvas (call on resize). */
  fit(): void
  /** Advance the animation by `dt` seconds and redraw. */
  step(dt: number): void
  /** Start the build again from an empty site. */
  replay(): void
  /** Cursor position over the drawing, 0..1 on each axis (0.5 = centre). */
  pointer(x: number, y: number): void
}

export const FLOORS = 22

const N = FLOORS // floors
const M = 64 // points around each floor plate
const R0 = 4.2 // base radius
const TWIST = 0.066 // twist per floor (radians)
const D = 70 // camera distance
const FS = 1.4 // first floor start time
const DT = 0.2 // delay between floors
const FD = 0.7 // time to finish one floor
const TF = FS + (N - 1) * DT + FD // frame finished
const TD = TF + 1.5 // fully topped out
const SP = N + 1.75 // spire base
const SPT = SP + 3.6 // spire tip
const YAW0 = -0.6
const CY = 13 // camera target height
const GN = 15 // survey grid size

const profile = (k: number) => {
  const u = k / N
  return R0 * (1 + 0.1 * Math.sin(Math.PI * u) - 0.3 * u * u)
}

/** A rounded-square floor plate, rotated by `th`, at height `y`. */
function plate(r: number, th: number, y: number) {
  const a = new Float32Array(M * 3)
  const ct = Math.cos(th)
  const st = Math.sin(th)
  for (let i = 0; i < M; i++) {
    const t = (i / M) * Math.PI * 2
    const c = Math.cos(t)
    const s = Math.sin(t)
    const x = Math.sign(c) * Math.sqrt(Math.abs(c)) * r * 1.15
    const z = Math.sign(s) * Math.sqrt(Math.abs(s)) * r * 0.86
    a[i * 3] = x * ct - z * st
    a[i * 3 + 1] = y
    a[i * 3 + 2] = x * st + z * ct
  }
  return a
}

export function createTower(cv: HTMLCanvasElement, hud: TowerHud, reduced: boolean): Tower {
  const g = cv.getContext('2d')
  if (!g) return { fit() {}, step() {}, replay() {}, pointer() {} }

  const plates: Float32Array[] = []
  for (let k = 0; k <= N; k++) plates.push(plate(profile(k), k * TWIST, k))
  const crownLift = [0.7, 1.3, 1.75]
  const crowns = [0.74, 0.5, 0.27].map((m, j) => plate(profile(N) * m, (N + j + 1) * TWIST, N + crownLift[j]))
  const CRX = -7.6 * Math.cos(YAW0) + 2 * Math.sin(YAW0)
  const CRZ = 7.6 * Math.sin(YAW0) + 2 * Math.cos(YAW0)

  const dust: [number, number, number, number][] = []
  for (let i = 0; i < 120; i++) {
    const a = Math.random() * 6.283
    const r = 6 + Math.random() * 10
    dust.push([Math.cos(a) * r, Math.random() * 30, Math.sin(a) * r, Math.random()])
  }

  let yaw = YAW0, pitch = 0.3, drift = 0, pmx = 0.5, pmy = 0.5
  let cY = 1, sY = 0, cP = 1, sP = 0, fl = D, ox = 0, oy = 0, LW = 1, cw = 0, ch = 0, dpr = 1
  let bt = reduced ? TD + 3.4 : 0 // build time in seconds
  let level = 0, lastLevel = -1, lastStage = ''
  const sparks: { x: number; y: number; vx: number; vy: number; l: number }[] = []

  // projection
  const pt = { x: 0, y: 0, f: 0 }
  function PR(X: number, y: number, Z0: number) {
    const Y0 = y - CY
    const Y = Y0 * cP + Z0 * sP
    const Z = -Y0 * sP + Z0 * cP
    const s = fl / (D + Z)
    pt.x = ox + X * s
    pt.y = oy - Y * s
    pt.f = clamp(0.5 - (Z0 * cP) / (R0 * 2.3)) // 1 = facing the viewer
    return pt
  }
  function P(x: number, y: number, z: number) {
    return PR(x * cY - z * sY, y, x * sY + z * cY)
  }

  const NP = (N + 1) * M
  const PX = new Float32Array(NP), PY = new Float32Array(NP), PF = new Float32Array(NP)
  const QX = new Float32Array(3 * M), QY = new Float32Array(3 * M), QF = new Float32Array(3 * M)
  const GX = new Float32Array(GN * GN), GY = new Float32Array(GN * GN)

  // line segments bucketed by opacity (13 levels) and colour (white / blue), stroked in batches
  const BK: number[][][] = [[], []]
  for (let q = 0; q < 13; q++) {
    BK[0].push([])
    BK[1].push([])
  }
  function S(x1: number, y1: number, x2: number, y2: number, a: number, c: number) {
    const q = Math.round(a * 12)
    if (q > 0) BK[c][q > 12 ? 12 : q].push(x1, y1, x2, y2)
  }
  function L3(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, a: number, c: number) {
    P(x1, y1, z1)
    const ax = pt.x, ay = pt.y, af = pt.f
    P(x2, y2, z2)
    S(ax, ay, pt.x, pt.y, a * (0.35 + (0.65 * (af + pt.f)) / 2), c)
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
  function edge(b: number, i1: number, i2: number, fr: number, hb: number, tips: number[], lastSeg: boolean) {
    const j1 = b + (((i1 % M) + M) % M)
    const j2 = b + (((i2 % M) + M) % M)
    const x2 = PX[j1] + (PX[j2] - PX[j1]) * fr
    const y2 = PY[j1] + (PY[j2] - PY[j1]) * fr
    const a = 0.8 * (0.2 + (0.8 * (PF[j1] + PF[j2])) / 2)
    if (hb > 0) S(PX[j1], PY[j1], x2, y2, a * hb, 1)
    S(PX[j1], PY[j1], x2, y2, a * (1 - hb), 0)
    if (lastSeg && fr < 1) tips.push(x2, y2)
  }

  function fit() {
    const r = cv.getBoundingClientRect()
    dpr = Math.min(2, window.devicePixelRatio || 1)
    cw = r.width
    ch = r.height
    if (!cw || !ch) return
    cv.width = Math.round(cw * dpr)
    cv.height = Math.round(ch * dpr)
    LW = dpr > 1 ? 0.85 : 1
    cP = Math.cos(0.3)
    sP = Math.sin(0.3)
    fl = D
    ox = 0
    oy = 0
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
    const extents = [[-11, 26.8, 0], [-7.6, 0, 2], [5.3, 0, -2], [-5.3, 0, -2], [0, 0, -5.4], [5.3, 11, 0], [0, 28.6, 0], [5.3, 0, 3]]
    for (const [X, y, Z] of extents) {
      PR(X, y, Z)
      x0 = Math.min(x0, pt.x); x1 = Math.max(x1, pt.x)
      y0 = Math.min(y0, pt.y); y1 = Math.max(y1, pt.y)
    }
    const k = Math.min((cw * 0.92) / (x1 - x0), (ch * 0.9) / (y1 - y0))
    fl = D * k
    ox = Math.max(cw * 0.04 - x0 * k, Math.min(cw * 0.96 - x1 * k, cw * 0.44 - ((x0 + x1) / 2) * k))
    oy = ch / 2 - ((y0 + y1) / 2) * k
    draw()
  }

  function draw() {
    if (!cw || !g) return
    const ctx = g
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, cw, ch)
    cY = Math.cos(yaw); sY = Math.sin(yaw); cP = Math.cos(pitch); sP = Math.sin(pitch)

    for (let k = 0; k <= N; k++) {
      const p = plates[k]
      for (let i = 0; i < M; i++) {
        P(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])
        const j = k * M + i
        PX[j] = pt.x; PY[j] = pt.y; PF[j] = pt.f
      }
    }
    for (let c = 0; c < 3; c++) {
      const p = crowns[c]
      for (let i = 0; i < M; i++) {
        P(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])
        const j = c * M + i
        QX[j] = pt.x; QY[j] = pt.y; QF[j] = pt.f
      }
    }
    for (let i = 0; i < GN; i++) {
      for (let j = 0; j < GN; j++) {
        P((i - 7) * 2, 0, (j - 7) * 2)
        GX[i * GN + j] = pt.x
        GY[i * GN + j] = pt.y
      }
    }

    // floating dust
    ctx.fillStyle = '#fff'
    for (const d of dust) {
      P(d[0], d[1], d[2])
      ctx.globalAlpha = 0.05 + 0.22 * pt.f * d[3]
      ctx.fillRect(pt.x, pt.y, 1.3, 1.3)
    }
    ctx.globalAlpha = 1

    // survey grid and site boundary
    const pg = easeOut(clamp(bt / 1.4))
    const reach = pg * 14 + 0.01
    for (let i = 0; i < GN; i++) {
      for (let j = 0; j < GN; j++) {
        const x = (i - 7) * 2, z = (j - 7) * 2, id = i * GN + j
        if (i < GN - 1 && Math.max(Math.abs(x), Math.abs(x + 2)) <= reach)
          S(GX[id], GY[id], GX[id + GN], GY[id + GN], 0.24 * Math.pow(clamp(1 - Math.hypot(x + 1, z) / 15), 1.6), 0)
        if (j < GN - 1 && Math.max(Math.abs(z), Math.abs(z + 2)) <= reach)
          S(GX[id], GY[id], GX[id + 1], GY[id + 1], 0.24 * Math.pow(clamp(1 - Math.hypot(x, z + 1) / 15), 1.6), 0)
      }
    }
    if (pg > 0) {
      ctx.setLineDash([3, 5])
      ctx.lineWidth = LW
      ctx.strokeStyle = `rgba(120,156,255,${(0.6 * pg).toFixed(3)})`
      ctx.beginPath()
      const corners = [[-9, -9], [9, -9], [9, 9], [-9, 9]]
      corners.forEach(([x, z], i) => {
        P(x, 0, z)
        if (i) ctx.lineTo(pt.x, pt.y)
        else ctx.moveTo(pt.x, pt.y)
      })
      ctx.closePath()
      ctx.stroke()
      ctx.setLineDash([])
    }
    // foundation piles
    const pp = easeOut(clamp((bt - 0.5) / 0.8))
    if (pp > 0) {
      const p = plates[0]
      for (let i = 0; i < M; i += 4) L3(p[i * 3], 0, p[i * 3 + 2], p[i * 3], -1.5 * pp, p[i * 3 + 2], 0.32, 0)
    }

    // which floors are complete
    let top = -1
    for (let k = 0; k <= N; k++) {
      const st = k ? FS + (k - 1) * DT : 0.8
      const u = (bt - st) / (k ? FD : 1.1)
      if (u <= 0) break
      if ((k ? (u - 0.3) / 0.7 : u) >= 1) top = k
    }
    level = Math.max(0, top)
    for (let k = 0; k <= top; k++) {
      ctx.fillStyle = k === top && bt < TF ? 'rgba(61,107,255,.08)' : 'rgba(255,255,255,.022)'
      ctx.beginPath()
      for (let i = 0; i < M; i++) {
        const j = k * M + i
        if (i) ctx.lineTo(PX[j], PY[j])
        else ctx.moveTo(PX[j], PY[j])
      }
      ctx.closePath()
      ctx.fill()
    }

    // after topping out, a blue scan line sweeps up the tower every few seconds
    let scanY = -99
    if (bt >= TD) {
      const ph = (bt - TD) % 8
      if (ph < 3.2) scanY = easeInOut(ph / 3.2) * (SPT + 1.5) - 0.5
    }

    // floors: columns rise, then the slab edge is drawn around
    const tips: number[] = []
    for (let k = 0; k <= N; k++) {
      const st = k ? FS + (k - 1) * DT : 0.8
      const u = (bt - st) / (k ? FD : 1.1)
      if (u <= 0) break
      const gc = k ? easeOut(clamp(u / 0.5)) : 1
      const gp = easeOut(clamp(k ? (u - 0.3) / 0.7 : u))
      const sc = scanY > -50 ? clamp(1 - Math.abs(k - scanY) / 1.8) : 0
      const hb = Math.max(clamp(1 - (u - 0.8) / 0.9), sc)
      const b = k * M
      const pv = b - M
      if (k) {
        const fa = clamp((bt - (TF - 0.5 + k * 0.04)) / 0.7)
        for (let i = 0; i < M; i += 2) {
          const main = i % 4 === 0
          if (!main && fa <= 0) continue
          const j0 = pv + i, j1 = b + i
          const t = main ? gc : 1
          const x2 = PX[j0] + (PX[j1] - PX[j0]) * t
          const y2 = PY[j0] + (PY[j1] - PY[j0]) * t
          const a = (main ? 0.55 : 0.3 * fa) * (0.18 + (0.82 * (PF[j0] + PF[j1])) / 2)
          if (main && hb > 0) {
            S(PX[j0], PY[j0], x2, y2, a * hb, 1)
            S(PX[j0], PY[j0], x2, y2, a * (1 - hb), 0)
          } else S(PX[j0], PY[j0], x2, y2, a, 0)
        }
      }
      if (gp > 0) {
        const n = (gp * M) / 2
        for (let s = 0; s < n; s++) {
          const fr = Math.min(1, n - s)
          const ls = s + 1 >= n
          edge(b, 48 + s, 49 + s, fr, hb, tips, ls)
          edge(b, 48 - s, 47 - s, fr, hb, tips, ls)
        }
      }
    }

    // concrete core leads the floors
    const cl = clamp((bt - (FS - 3 * DT)) / DT, 0, N)
    if (cl > 0) {
      const C = [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]]
      for (const [x, z] of C) L3(x, 0, z, x, cl, z, 0.34, 0)
      for (let y = 2; y <= cl; y += 2) {
        for (let i = 0; i < 4; i++) {
          const a = C[i], c = C[(i + 1) % 4]
          L3(a[0], y, a[1], c[0], y, c[1], 0.2, 0)
        }
      }
      if (bt < TF) {
        for (let i = 0; i < 4; i++) {
          const a = C[i], c = C[(i + 1) % 4]
          L3(a[0], cl, a[1], c[0], cl, c[1], 0.9, 1)
        }
      }
    }

    // tower crane climbs with the core, then leaves
    const ca = clamp((bt - 0.4) / 0.6) * (1 - clamp((bt - TF - 0.2) / 1.2))
    if (ca > 0) {
      const tp = Math.min(cl, N) + 4.2
      const w = 0.38
      const a = 0.5 * ca
      const sl = Math.atan2(-CRZ, -CRX) + 0.22 * Math.sin(bt * 0.35)
      const dx = Math.cos(sl), dz = Math.sin(sl)
      for (const [ex, ez] of [[-w, -w], [w, -w], [w, w], [-w, w]]) L3(CRX + ex, 0, CRZ + ez, CRX + ex, tp, CRZ + ez, a, 0)
      for (let y = 0; y < tp - 0.8; y += 0.8) {
        L3(CRX - w, y, CRZ - w, CRX + w, y + 0.8, CRZ - w, a * 0.6, 0)
        L3(CRX - w, y + 0.8, CRZ + w, CRX - w, y, CRZ - w, a * 0.6, 0)
      }
      const J = (d1: number, y1: number, d2: number, y2: number, aa: number, c: number) =>
        L3(CRX + dx * d1, y1, CRZ + dz * d1, CRX + dx * d2, y2, CRZ + dz * d2, aa, c)
      J(-3.6, tp, 11, tp, a, 0)
      J(-3.6, tp + 0.6, 11, tp + 0.6, a * 0.7, 0)
      for (let d = -3.6; d < 10.9; d += 0.9) J(d, tp, d + 0.9, tp + 0.6, a * 0.45, 0)
      J(0, tp, 0, tp + 2.6, a, 0)
      J(0, tp + 2.6, 11, tp + 0.6, a * 0.6, 0)
      J(0, tp + 2.6, -3.6, tp + 0.6, a * 0.6, 0)
      J(-3.6, tp - 1, -2.4, tp - 1, a, 0)
      J(-3.6, tp - 1, -3.6, tp, a, 0)
      J(-2.4, tp - 1, -2.4, tp, a, 0)
      const dT = Math.hypot(CRX, CRZ) - 0.6 + 0.7 * Math.sin(bt * 0.6)
      const hy = Math.min(level + 1.6, N + 1)
      J(dT, tp, dT, hy, 0.8 * ca, 1)
      J(dT - 0.3, hy, dT + 0.3, hy, 0.8 * ca, 1)
    }

    // crown and spire
    const cs = TF - 0.2
    for (let c = 0; c < 3; c++) {
      const pc = easeOut(clamp((bt - cs - c * 0.2) / 0.5))
      if (pc <= 0) break
      const b = c * M
      for (let i = 0; i < M; i++) {
        const j1 = b + i, j2 = b + ((i + 1) % M)
        S(QX[j1], QY[j1], QX[j2], QY[j2], 0.75 * pc * (0.2 + (0.8 * (QF[j1] + QF[j2])) / 2), 0)
      }
      for (let i = 0; i < M; i += 8) {
        const j0 = c ? b - M + i : N * M + i
        const x0 = c ? QX[j0] : PX[j0]
        const y0 = c ? QY[j0] : PY[j0]
        const f0 = c ? QF[j0] : PF[j0]
        S(x0, y0, QX[b + i], QY[b + i], 0.5 * pc * (0.2 + 0.8 * f0), 0)
      }
    }
    const ps = easeOut(clamp((bt - cs - 0.7) / 0.6))
    if (ps > 0) L3(0, SP, 0, 0, SP + (SPT - SP) * ps, 0, 0.9, 0)

    flush(ctx)

    // beacon on the spire
    if (ps >= 1) {
      P(0, SPT, 0)
      const pu = 0.35 + 0.65 * Math.max(0, Math.sin(bt * 2.4))
      ctx.fillStyle = `rgba(61,107,255,${(0.25 * pu).toFixed(3)})`
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, 9, 0, 6.283)
      ctx.fill()
      ctx.fillStyle = `rgba(160,185,255,${pu.toFixed(3)})`
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, 2.2, 0, 6.283)
      ctx.fill()
    }

    // welding sparks where slab edges are being drawn
    if (!reduced) {
      for (let i = 0; i < tips.length; i += 2) {
        if (Math.random() < 0.55 && sparks.length < 180)
          sparks.push({ x: tips[i], y: tips[i + 1], vx: (Math.random() - 0.5) * 70, vy: -Math.random() * 50 - 10, l: 0.5 + Math.random() * 0.5 })
      }
    }
    for (const s of sparks) {
      ctx.fillStyle = s.l > 0.55 ? `rgba(160,185,255,${s.l.toFixed(2)})` : `rgba(255,255,255,${s.l.toFixed(2)})`
      ctx.fillRect(s.x, s.y, 1.6, 1.6)
    }

    updateHud()
  }

  function updateHud() {
    if (level !== lastLevel) {
      lastLevel = level
      hud.level.textContent = String(level).padStart(2, '0')
      hud.elevation.textContent = '+' + (level * 4.2).toFixed(1) + ' m'
    }
    const stage =
      bt < 0.8 ? 'Surveying the site'
      : bt < FS + 0.3 ? 'Pouring foundation'
      : bt < TF ? 'Raising the frame'
      : bt < TD ? 'Topping out'
      : 'Topped out'
    if (stage !== lastStage) {
      lastStage = stage
      hud.stage.textContent = stage
    }
    hud.bar.style.transform = `scaleX(${clamp(bt / TD).toFixed(3)})`
  }

  return {
    fit,
    step(dt) {
      bt += dt
      drift += dt * (bt > TD ? 0.1 : 0.025)
      const k = Math.min(1, dt * 2.5)
      yaw += (YAW0 + drift + (pmx - 0.5) * 0.9 - yaw) * k
      pitch += (0.3 + (pmy - 0.5) * 0.22 - pitch) * k
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.vy += 170 * dt
        s.l -= dt * 1.4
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
