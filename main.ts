// Nonogram solver — Build the best nonogram solver, 2 December 2026
// Strategy: exact line DP to a fixed point, loopy belief propagation (BP)
// over the row/column factor graph, then deterministic DFS with full
// probing at every node — but each node's probe is work-capped and its
// trials run in BP order (most-certain cells first), the root probe is
// capped, and each puzzle's share of the remaining budget is capped so
// one hard puzzle cannot starve the rest (see FIX_REPORT.md).
// All budgets are counted in work (line solves + BP sweeps), never wall
// clock, so two executions write identical bytes. Single file, plain
// JavaScript (Node 22 strips .ts types).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const UNKNOWN = 0, FILLED = 1, EMPTY = 2;

// Budgets (work units, never wall clock, so two runs agree byte for byte).
// Fixer (2 Dec 2026, see FIX_REPORT.md): root probe capped so a stuck
// probe cannot starve the DFS; each DFS node's probe capped so the search
// explores ~3x more nodes; probe trials run in BP order; each puzzle's
// share of the REMAINING budget capped so one hard puzzle cannot leave
// the rest with a zero cap.
const FIX_ROOT_CAP = 60000;  // root probe work cap
const FIX_NODE_CAP = 3000;   // per-DFS-node probe work cap
const FIX_SHARE = 0.35;      // max share of remaining budget per puzzle
const FIX_BP_SWEEPS = 60;    // BP sweeps for the post-probe branch order

// ---------------------------------------------------------------- line DP
// solveLine(line, clue, out): every cell the exact DP settles. Returns false
// when no placement of the blocks is consistent with the partial line.
// out[c]: UNKNOWN (both possible), FILLED (filled in every placement),
//         EMPTY (empty in every placement).
function solveLine(line, clue, out, scratch) {
  const L = line.length, k = clue.length;
  const { pe, pf, fwd, bwd, canE, mark } = scratch;
  pe[0] = 0; pf[0] = 0;
  for (let i = 0; i < L; i++) {
    pe[i + 1] = pe[i] + (line[i] === EMPTY ? 1 : 0);
    pf[i + 1] = pf[i] + (line[i] === FILLED ? 1 : 0);
  }
  const noE = (a, b) => pe[b] - pe[a] === 0;
  const noF = (a, b) => pf[b] - pf[a] === 0;
  const W1 = L + 1;
  for (let i = 0; i <= L; i++) fwd[i] = noF(0, i) ? 1 : 0;
  for (let j = 1; j <= k; j++) {
    const len = clue[j - 1];
    const base = j * W1, prev = (j - 1) * W1;
    fwd[base] = 0; // j blocks cannot fit in zero cells (scratch is reused)
    for (let i = 1; i <= L; i++) {
      let ok = fwd[base + i - 1] === 1 && line[i - 1] !== FILLED;
      const s = i - len;
      if (!ok && s >= 0 && noE(s, i)) {
        if (j === 1) ok = fwd[s] === 1;
        else ok = s >= 1 && line[s - 1] !== FILLED && fwd[prev + s - 1] === 1;
      }
      fwd[base + i] = ok ? 1 : 0;
    }
  }
  if (fwd[k * W1 + L] !== 1) return false;
  const W2 = L + 2;
  for (let i = 0; i <= L; i++) bwd[k * W2 + i] = noF(i, L) ? 1 : 0;
  for (let j = k - 1; j >= 0; j--) {
    const len = clue[j];
    const base = j * W2, next = (j + 1) * W2;
    bwd[base + L] = 0; // blocks j.. cannot fit in an empty suffix (scratch reused)
    for (let i = L - 1; i >= 0; i--) {
      let ok = line[i] !== FILLED && bwd[base + i + 1] === 1;
      const e = i + len;
      if (!ok && e <= L && noE(i, e)) {
        if (j === k - 1) ok = bwd[k * W2 + e] === 1;
        else ok = e < L && line[e] !== FILLED && bwd[next + e + 1] === 1;
      }
      bwd[base + i] = ok ? 1 : 0;
    }
  }
  for (let c = 0; c < L; c++) canE[c] = 0;
  for (let c = 0; c < L; c++) {
    if (line[c] === FILLED) continue;
    for (let j = 0; j <= k; j++) {
      if (fwd[j * W1 + c] === 1 && bwd[j * W2 + c + 1] === 1) { canE[c] = 1; break; }
    }
  }
  for (let i = 0; i <= L; i++) mark[i] = 0;
  for (let j = 0; j < k; j++) {
    const len = clue[j];
    for (let s = 0; s + len <= L; s++) {
      if (!noE(s, s + len)) continue;
      const left = j === 0 ? fwd[s] === 1
        : s >= 1 && line[s - 1] !== FILLED && fwd[j * W1 + s - 1] === 1;
      if (!left) continue;
      const e = s + len;
      const right = j === k - 1 ? bwd[k * W2 + e] === 1
        : e < L && line[e] !== FILLED && bwd[(j + 1) * W2 + e + 1] === 1;
      if (!right) continue;
      mark[s]++; mark[e]--;
    }
  }
  let run = 0;
  for (let c = 0; c < L; c++) {
    run += mark[c];
    const f = run > 0, e = canE[c] === 1;
    if (!f && !e) return false;
    out[c] = f && e ? UNKNOWN : f ? FILLED : EMPTY;
  }
  return true;
}

function makeScratch(maxL, maxK) {
  return {
    pe: new Int32Array(maxL + 1), pf: new Int32Array(maxL + 1),
    fwd: new Uint8Array((maxK + 1) * (maxL + 1)),
    bwd: new Uint8Array((maxK + 1) * (maxL + 2)),
    canE: new Uint8Array(maxL), mark: new Int32Array(maxL + 1),
  };
}

// Log-space helpers for the BP line DP.
const NEG = -Infinity;
function logAddExp(a, b) {
  if (a === NEG) return b;
  if (b === NEG) return a;
  if (a < b) { const t = a; a = b; b = t; }
  const d = b - a;
  return d < -745 ? a : a + Math.log1p(Math.exp(d));
}

// BP line marginals, in log space.
// line: Int8Array L (0 unknown, 1 filled, 2 empty); clue: block lengths.
// inB: Float64Array L, P(filled) from the OTHER factor (already clamped).
// out: Float64Array L, this factor's message P(filled) per cell.
// tmp: preallocated buffers.
function bpLine(line, clue, inB, out, tmp) {
  const L = line.length, k = clue.length;
  const { lw0, lw1, p0, p1, b0, b1, F, B, logP0, logP1 } = tmp;
  for (let i = 0; i < L; i++) {
    const v = line[i];
    if (v === FILLED) { lw0[i] = NEG; lw1[i] = 0; }
    else if (v === EMPTY) { lw0[i] = 0; lw1[i] = NEG; }
    else {
      const b = inB[i] < 1e-6 ? 1e-6 : inB[i] > 1 - 1e-6 ? 1 - 1e-6 : inB[i];
      lw0[i] = Math.log(1 - b); lw1[i] = Math.log(b);
    }
  }
  // prefix sums, treating -Inf as 0 with a separate impossibility count
  p0[0] = 0; p1[0] = 0; b0[0] = 0; b1[0] = 0;
  for (let i = 0; i < L; i++) {
    p0[i + 1] = p0[i] + (lw0[i] === NEG ? 0 : lw0[i]);
    p1[i + 1] = p1[i] + (lw1[i] === NEG ? 0 : lw1[i]);
    b0[i + 1] = b0[i] + (lw0[i] === NEG ? 1 : 0);
    b1[i + 1] = b1[i] + (lw1[i] === NEG ? 1 : 0);
  }
  const sum0 = (a, b) => (b0[b] - b0[a] > 0 ? NEG : p0[b] - p0[a]);
  const sum1 = (a, b) => (b1[b] - b1[a] > 0 ? NEG : p1[b] - p1[a]);
  const W1 = L + 1;
  // F[j*W1+i]: log weight of first j blocks placed in [0,i).
  for (let i = 0; i <= L; i++) F[i] = sum0(0, i);
  for (let j = 1; j <= k; j++) {
    const len = clue[j - 1];
    const base = j * W1, prev = (j - 1) * W1;
    F[base] = NEG;
    for (let i = 1; i <= L; i++) {
      let v = (line[i - 1] !== FILLED && F[base + i - 1] !== NEG) ? F[base + i - 1] + lw0[i - 1] : NEG;
      const s = i - len;
      if (s >= 0) {
        const blockW = sum1(s, i);
        if (blockW !== NEG) {
          let left;
          if (j === 1) left = sum0(0, s);
          else left = (s >= 1 && line[s - 1] !== FILLED && F[prev + s - 1] !== NEG)
            ? F[prev + s - 1] + lw0[s - 1] : NEG;
          if (left !== NEG) v = logAddExp(v, left + blockW);
        }
      }
      F[base + i] = v;
    }
  }
  if (F[k * W1 + L] === NEG) return false; // contradictory line
  const W2 = L + 2;
  // B[j*W2+i]: log weight of blocks j..k-1 placed in [i,L).
  for (let i = 0; i <= L; i++) B[k * W2 + i] = sum0(i, L);
  for (let j = k - 1; j >= 0; j--) {
    const len = clue[j];
    const base = j * W2, next = (j + 1) * W2;
    B[base + L] = NEG;
    for (let i = L - 1; i >= 0; i--) {
      let v = (line[i] !== FILLED && B[base + i + 1] !== NEG) ? B[base + i + 1] + lw0[i] : NEG;
      const e = i + len;
      if (e <= L) {
        const blockW = sum1(i, e);
        if (blockW !== NEG) {
          let right;
          if (j === k - 1) right = B[k * W2 + e];
          else right = (e < L && line[e] !== FILLED && B[next + e + 1] !== NEG)
            ? B[next + e + 1] + lw0[e] : NEG;
          if (right !== NEG) v = logAddExp(v, blockW + right);
        }
      }
      B[base + i] = v;
    }
  }
  // Marginals.
  for (let c = 0; c < L; c++) {
    let lp0 = NEG;
    for (let j = 0; j <= k; j++) {
      const a = F[j * W1 + c], b = B[j * W2 + c + 1];
      if (a !== NEG && b !== NEG && lw0[c] !== NEG) lp0 = logAddExp(lp0, a + lw0[c] + b);
    }
    let lp1 = NEG;
    for (let j = 0; j < k; j++) {
      const len = clue[j];
      for (let s = c - len + 1; s <= c; s++) {
        if (s < 0 || s + len > L) continue;
        const blockW = sum1(s, s + len);
        if (blockW === NEG) continue;
        let left;
        if (j === 0) left = sum0(0, s);
        else left = (s >= 1 && line[s - 1] !== FILLED && F[j * W1 + s - 1] !== NEG)
          ? F[j * W1 + s - 1] + lw0[s - 1] : NEG;
        if (left === NEG) continue;
        const e = s + len;
        let right;
        if (j === k - 1) right = B[k * W2 + e];
        else right = (e < L && line[e] !== FILLED && B[(j + 1) * W2 + e + 1] !== NEG)
          ? B[(j + 1) * W2 + e + 1] + lw0[e] : NEG;
        if (right === NEG) continue;
        lp1 = logAddExp(lp1, left + blockW + right);
      }
    }
    logP0[c] = lp0; logP1[c] = lp1;
    if (lp0 === NEG && lp1 === NEG) return false;
    const m = logAddExp(lp0, lp1);
    let p = lp1 === NEG ? 0 : lp0 === NEG ? 1 : Math.exp(lp1 - m);
    if (!(p >= 0)) p = 0.5;
    out[c] = p < 1e-9 ? 1e-9 : p > 1 - 1e-9 ? 1 - 1e-9 : p;
  }
  return true;
}

function makeBpTmp(maxL, maxK) {
  return {
    lw0: new Float64Array(maxL), lw1: new Float64Array(maxL),
    p0: new Float64Array(maxL + 1), p1: new Float64Array(maxL + 1),
    b0: new Int32Array(maxL + 1), b1: new Int32Array(maxL + 1),
    F: new Float64Array((maxK + 1) * (maxL + 1)),
    B: new Float64Array((maxK + 1) * (maxL + 2)),
    logP0: new Float64Array(maxL), logP1: new Float64Array(maxL),
  };
}

// ---------------------------------------------------------------- solver
class Solver {
  constructor(puzzle) {
    this.W = puzzle.width; this.H = puzzle.height;
    this.rows = puzzle.rows; this.cols = puzzle.cols;
    const maxL = Math.max(this.W, this.H);
    let maxK = 0;
    for (const c of [...this.rows, ...this.cols]) maxK = Math.max(maxK, c.length);
    this.scratch = makeScratch(maxL, maxK);
    this.bpTmp = makeBpTmp(maxL, maxK);
    this.rowBuf = new Int8Array(this.W); this.rowOut = new Int8Array(this.W);
    this.colBuf = new Int8Array(this.H); this.colOut = new Int8Array(this.H);
    this.rowDirty = new Uint8Array(this.H);
    this.colDirty = new Uint8Array(this.W);
    this.rowIn = new Float64Array(this.W); this.colIn = new Float64Array(this.H);
    this.rowMsgOut = new Float64Array(this.W); this.colMsgOut = new Float64Array(this.H);
    // BP messages: P(filled) from the row / column factor for each cell.
    this.rowMsg = new Float64Array(this.W * this.H).fill(0.5);
    this.colMsg = new Float64Array(this.W * this.H).fill(0.5);
    this.beliefs = new Float64Array(this.W * this.H).fill(0.5);
    this.order = null;      // BP branch order (built by bpOrder)
    this.likely = null;     // most likely value per cell in the order
    this.probeOrder = null; // cell order probe() tries (BP order when set)
    this.restarts = 0; this.dfsNodes = 0;
    this.work = 0;          // line solves spent (+ BP sweeps counted as W+H each)
    this.probeWork = 0;
    this.searchWork = 0;
    this.budget = Infinity;
  }
  get over() { return this.work > this.budget; }

  lineFits(line, clue) {
    let k = 0, run = 0;
    for (let i = 0; i < line.length; i++) {
      if (line[i] === FILLED) run++;
      else if (run > 0) {
        if (k >= clue.length || clue[k] !== run) return false;
        k++; run = 0;
      }
    }
    if (run > 0) {
      if (k >= clue.length || clue[k] !== run) return false;
      k++;
    }
    return k === clue.length;
  }

  lineSolve(grid, dirtyRows, dirtyCols) {
    const { W, H, rows, cols } = this;
    const rowDirty = dirtyRows ?? this.rowDirty.fill(1);
    const colDirty = dirtyCols ?? this.colDirty.fill(1);
    for (let more = true; more;) {
      more = false;
      for (let y = 0; y < H; y++) {
        if (!rowDirty[y]) continue;
        rowDirty[y] = 0;
        let unk = 0;
        for (let x = 0; x < W; x++) { this.rowBuf[x] = grid[y * W + x]; if (this.rowBuf[x] === UNKNOWN) unk++; }
        if (unk === 0) { if (!this.lineFits(this.rowBuf, rows[y])) return 'contradiction'; continue; }
        if (++this.work > this.budget) return 'stuck';
        if (!solveLine(this.rowBuf, rows[y], this.rowOut, this.scratch)) return 'contradiction';
        for (let x = 0; x < W; x++) {
          if (this.rowOut[x] !== this.rowBuf[x]) { grid[y * W + x] = this.rowOut[x]; colDirty[x] = 1; more = true; }
        }
      }
      for (let x = 0; x < W; x++) {
        if (!colDirty[x]) continue;
        colDirty[x] = 0;
        let unk = 0;
        for (let y = 0; y < H; y++) { this.colBuf[y] = grid[y * W + x]; if (this.colBuf[y] === UNKNOWN) unk++; }
        if (unk === 0) { if (!this.lineFits(this.colBuf, cols[x])) return 'contradiction'; continue; }
        if (++this.work > this.budget) return 'stuck';
        if (!solveLine(this.colBuf, cols[x], this.colOut, this.scratch)) return 'contradiction';
        for (let y = 0; y < H; y++) {
          if (this.colOut[y] !== this.colBuf[y]) { grid[y * W + x] = this.colOut[y]; rowDirty[y] = 1; more = true; }
        }
      }
    }
    for (let i = 0; i < grid.length; i++) if (grid[i] === UNKNOWN) return 'stuck';
    return this.verify(grid) ? 'solved' : 'contradiction';
  }

  verify(grid) {
    const { W, H, rows, cols } = this;
    const clueOf = (get, n) => {
      const out = []; let run = 0;
      for (let i = 0; i < n; i++) {
        if (get(i) === FILLED) run++;
        else if (run > 0) { out.push(run); run = 0; }
      }
      if (run > 0) out.push(run);
      return out;
    };
    const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
    for (let y = 0; y < H; y++)
      if (!same(clueOf((x) => grid[y * W + x], W), rows[y])) return false;
    for (let x = 0; x < W; x++)
      if (!same(clueOf((y) => grid[y * W + x], H), cols[x])) return false;
    return true;
  }

  // One BP sweep: rows then columns. Returns max message change.
  // damp: weight kept on the old message (0.85 tames loopy-BP oscillation).
  bpSweep(grid, damp = 0.85) {
    const { W, H, rows, cols } = this;
    let maxCh = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        this.rowBuf[x] = grid[y * W + x];
        this.rowIn[x] = this.colMsg[y * W + x];
      }
      if (!bpLine(this.rowBuf, rows[y], this.rowIn, this.rowMsgOut, this.bpTmp)) continue;
      for (let x = 0; x < W; x++) {
        const c = y * W + x;
        const nv = damp * this.rowMsg[c] + (1 - damp) * this.rowMsgOut[x];
        const d = Math.abs(nv - this.rowMsg[c]);
        if (d > maxCh) maxCh = d;
        this.rowMsg[c] = nv;
      }
    }
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) {
        this.colBuf[y] = grid[y * W + x];
        this.colIn[y] = this.rowMsg[y * W + x];
      }
      if (!bpLine(this.colBuf, cols[x], this.colIn, this.colMsgOut, this.bpTmp)) continue;
      for (let y = 0; y < H; y++) {
        const c = y * W + x;
        const nv = damp * this.colMsg[c] + (1 - damp) * this.colMsgOut[y];
        const d = Math.abs(nv - this.colMsg[c]);
        if (d > maxCh) maxCh = d;
        this.colMsg[c] = nv;
      }
    }
    // combined beliefs
    for (let i = 0; i < W * H; i++) {
      if (grid[i] !== UNKNOWN) { this.beliefs[i] = grid[i] === FILLED ? 1 : 0; continue; }
      const r = this.rowMsg[i], c = this.colMsg[i];
      const num = r * c, den = num + (1 - r) * (1 - c);
      this.beliefs[i] = den > 0 ? num / den : 0.5;
    }
    this.work += W + H; // one sweep costs about as much as a full line pass
    return maxCh;
  }

  // Run BP sweeps and build the static branch order: unknown cells most
  // certain first, with their most likely value. Stored for search().
  bpOrder(grid, sweeps) {
    for (let i = 0; i < sweeps; i++) {
      if (this.over) break;
      if (this.bpSweep(grid) < 5e-3 && i >= 10) break;
    }
    const order = [];
    for (let i = 0; i < grid.length; i++) if (grid[i] === UNKNOWN) order.push(i);
    order.sort((a, b) => Math.abs(this.beliefs[b] - 0.5) - Math.abs(this.beliefs[a] - 0.5));
    this.order = order;
    this.likely = new Int8Array(grid.length);
    for (const c of order) this.likely[c] = this.beliefs[c] >= 0.5 ? FILLED : EMPTY;
  }

  trial(grid, cell, value) {
    const g = grid.slice();
    g[cell] = value;
    const dr = new Uint8Array(this.H), dc = new Uint8Array(this.W);
    dr[(cell / this.W) | 0] = 1; dc[cell % this.W] = 1;
    return { grid: g, status: this.lineSolve(g, dr, dc) };
  }

  // Full probing: every unknown cell is tried both ways; contradictions
  // rule values out, agreements between the trials set cells. Loops until
  // a full pass moves nothing. `cap` bounds the work spent here.
  probe(grid, cap) {
    const startWork = this.work;
    let r = this.lineSolve(grid);
    if (r !== 'stuck' || this.over) return r;
    const { W, H } = this;
    const tryCells = this.probeOrder ?? null;
    for (let moved = true; moved && !this.over && this.work - startWork < cap;) {
      moved = false;
      const nTry = tryCells ? tryCells.length : grid.length;
      for (let ti = 0; ti < nTry; ti++) {
        const cell = tryCells ? tryCells[ti] : ti;
        if (grid[cell] !== UNKNOWN || this.over || this.work - startWork >= cap) continue;
        const a = this.trial(grid, cell, FILLED);
        if (a.status === 'solved') { grid.set(a.grid); return 'solved'; }
        if (this.over) return 'stuck';
        const b = this.trial(grid, cell, EMPTY);
        if (b.status === 'solved' && a.status === 'contradiction') { grid.set(b.grid); return 'solved'; }
        if (a.status === 'contradiction' && b.status === 'contradiction') return 'contradiction';
        let changed = false;
        if (a.status === 'contradiction') { grid.set(b.grid); changed = true; }
        else if (b.status === 'contradiction') { grid.set(a.grid); changed = true; }
        else {
          for (let i = 0; i < grid.length; i++) {
            if (grid[i] === UNKNOWN && a.grid[i] !== UNKNOWN && a.grid[i] === b.grid[i]) {
              grid[i] = a.grid[i]; changed = true;
            }
          }
          if (changed) {
            const s = this.lineSolve(grid);
            if (s !== 'stuck') return s;
          }
        }
        if (changed) moved = true;
      }
    }
    return 'stuck';
  }

  // Branch cell: first still-unknown cell in the static BP order (most
  // certain first), value order = most likely first. Falls back to the
  // fewest-unknowns line when no BP order exists.
  branch(grid) {
    if (this.order) {
      for (let i = 0; i < this.order.length; i++) {
        const cell = this.order[i];
        if (grid[cell] === UNKNOWN) {
          const lv = this.likely[cell];
          return { cell, order: lv === FILLED ? [FILLED, EMPTY] : [EMPTY, FILLED] };
        }
      }
      return null;
    }
    const { W, H } = this;
    let best = -1, bestN = Infinity;
    for (let y = 0; y < H; y++) {
      let n = 0, first = -1;
      for (let x = 0; x < W; x++) if (grid[y * W + x] === UNKNOWN) { n++; if (first < 0) first = y * W + x; }
      if (n > 0 && n < bestN) { bestN = n; best = first; }
    }
    for (let x = 0; x < W; x++) {
      let n = 0, first = -1;
      for (let y = 0; y < H; y++) if (grid[y * W + x] === UNKNOWN) { n++; if (first < 0) first = y * W + x; }
      if (n > 0 && n < bestN) { bestN = n; best = first; }
    }
    if (best < 0) return null;
    return { cell: best, order: [FILLED, EMPTY] };
  }

  // DFS with probing at every node, but each node's probe is CAPPED:
  // an uncapped probe costs ~10k work on a 49x50 grid still mostly
  // unknown, so the DFS explored ~11 nodes before the budget died
  // (fresh14-i005). Capped probes let it explore ~3x more nodes, and
  // probe trials run in BP order (most-certain cells first) so the cap
  // spends trials where contradictions/agreements are likeliest.
  // The BP order is built AFTER the root probe, from the probed grid.
  search(grid) {
    const root = grid.slice();
    const s0 = this.probe(root, FIX_ROOT_CAP);
    if (s0 === 'solved') return root;
    if (s0 === 'contradiction' || this.over) return null;
    const sweeps = this.W * this.H <= 800 ? 25 : FIX_BP_SWEEPS;
    this.bpOrder(root, sweeps);
    this.probeOrder = this.order;
    if (this.over) return null;
    const b0 = this.branch(root);
    if (!b0) return this.verify(root) ? root : null;
    const stack = [{ grid: root, cell: b0.cell, order: b0.order, idx: 0 }];
    while (stack.length > 0) {
      if (this.over) return null;
      const f = stack[stack.length - 1];
      if (f.idx >= 2) { stack.pop(); continue; }
      const v = f.order[f.idx++];
      const g = f.grid.slice();
      g[f.cell] = v;
      this.dfsNodes++;
      const st = this.probe(g, FIX_NODE_CAP);
      if (st === 'solved') return g;
      if (st === 'contradiction') continue;
      const b = this.branch(g);
      if (!b) { if (this.verify(g)) return g; continue; }
      stack.push({ grid: g, cell: b.cell, order: b.order, idx: 0 });
    }
    return null;
  }

  // Full solve: line solve -> BP order -> DFS with probing at every node.
  solve(budget) {
    this.budget = budget;
    const grid = new Int8Array(this.W * this.H);
    const w0 = this.work;
    let r = this.lineSolve(grid);
    if (r === 'solved') return { grid, solved: true };
    if (r === 'contradiction' || this.over) return { grid, solved: false };
    const s = this.search(grid);
    this.probeWork = this.work - w0;
    if (s) return { grid: s, solved: true };
    return { grid, solved: false };
  }
}

// ---------------------------------------------------------------- puzzle IO
function readPuzzle(text) {
  const lines = text.trim().split('\n');
  const [width, height] = lines[0].split(' ').map(Number);
  const clue = (l) => (l.trim() === '0' ? [] : l.trim().split(/\s+/).map(Number));
  const rows = lines.slice(1, 1 + height).map(clue);
  const cols = lines.slice(1 + height, 1 + height + width).map(clue);
  return { width, height, rows, cols };
}

function gridText(puzzle, grid) {
  const out = [];
  for (let y = 0; y < puzzle.height; y++) {
    let row = '';
    for (let x = 0; x < puzzle.width; x++) row += grid[y * puzzle.width + x] === FILLED ? '#' : '.';
    out.push(row);
  }
  return out.join('\n') + '\n';
}

// ---------------------------------------------------------------- main
// Work budget (line solves + BP sweeps) for the whole set, split by size.
// Budgets are work, never the clock, so two executions agree byte for byte.
const TOTAL_BUDGET = 450000;

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const ids = readdirSync(I).sort();
const puzzles = ids.map((id) => ({ id, p: readPuzzle(readFileSync(join(I, id, 'puzzle.txt'), 'utf8')) }));
puzzles.sort((a, b) => a.p.width * a.p.height - b.p.width * b.p.height);
let remaining = TOTAL_BUDGET;
for (let pi = 0; pi < puzzles.length; pi++) {
  const { id, p } = puzzles[pi];
  const cells = p.width * p.height;
  let cap = Math.min(remaining, 30000 + cells * 60);
  // Anti-starvation (K2): one hard puzzle must not eat the budget of the
  // puzzles still unattempted — cap its share of the REMAINING budget.
  if (pi < puzzles.length - 1) cap = Math.min(cap, Math.floor(remaining * FIX_SHARE));
  const solver = new Solver(p);
  const { grid, solved } = solver.solve(cap);
  remaining -= solver.work;
  if (remaining < 0) remaining = 0;
  if (process.env.MAKEFUN_DEBUG) {
    console.error(`${id} ${p.width}x${p.height} cap=${cap} work=${solver.work} probe=${solver.probeWork} nodes=${solver.dfsNodes} solved=${solved} remaining=${remaining}`);
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), gridText(p, grid));
}
