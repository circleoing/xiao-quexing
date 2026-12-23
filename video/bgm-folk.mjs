import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'assets', 'bgm.wav');

const SR = 44100, DUR = 108, N = SR * DUR;
const L = new Float32Array(N), R = new Float32Array(N);

let seed = 20261223;
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

/* ---------- Karplus-Strong 拨弦：木吉他的基本音色 ---------- */
function pluck(freq, dur, amp, at, pan, bright) {
  const NN = Math.max(2, Math.round(SR / freq));
  const line = new Float32Array(NN);
  for (let i = 0; i < NN; i++) line[i] = rnd() * 2 - 1;
  // 拨片瞬态
  let idx = 0;
  const damp = 0.5 + 0.5 * bright * 0.996;
  const total = Math.floor(dur * SR);
  const start = Math.floor(at * SR);
  const gl = Math.sqrt(1 - pan), gr = Math.sqrt(pan);
  for (let k = 0; k < total; k++) {
    const o = start + k;
    if (o >= N) break;
    const cur = line[idx];
    const nxt = line[(idx + 1) % NN];
    line[idx] = (cur + nxt) * 0.5 * damp;
    const env = Math.exp(-k / SR * 1.25);
    const v = cur * amp * env;
    L[o] += v * gl;
    R[o] += v * gr;
    idx = (idx + 1) % NN;
  }
}

/* ---------- 和弦：F - C - Dm7 - Bb（民谣循环） ---------- */
const CH = {
  F:  { bass: 87.31,  arp: [174.61, 261.63, 329.63, 349.23, 440.00, 349.23, 261.63, 293.66] },
  C:  { bass: 65.41,  arp: [196.00, 261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 261.63] },
  Dm: { bass: 73.42,  arp: [220.00, 261.63, 349.23, 440.00, 523.25, 440.00, 349.23, 293.66] },
  Bb: { bass: 58.27,  arp: [174.61, 233.08, 293.66, 349.23, 466.16, 349.23, 293.66, 233.08] }
};
const PR = ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'C'];

const BAR = 4.0;                    // 每小节 4 秒
const bars = Math.ceil(DUR / BAR);

for (let b = 0; b < bars; b++) {
  const t0 = b * BAR;
  if (t0 >= DUR) break;
  const name = PR[b % PR.length];
  const ch = CH[name];

  // 段落密度
  const intro = t0 < 10;
  const outro = t0 >= 96;
  const body = !intro && !outro;

  // 低音
  pluck(ch.bass, intro ? 2.6 : 3.4, intro ? 0.16 : 0.22, t0, 0.5, 0.35);

  // 分解和弦：8 个八分音符，带轻微人味抖动
  for (let k = 0; k < 8; k++) {
    if (intro && k % 2 === 1) continue;          // 片头只弹半拍，留白
    if (outro && k > 3) continue;                // 片尾收掉后半
    const at = t0 + k * 0.5 + (rnd() - 0.5) * 0.035;
    if (at >= DUR - 0.4) continue;
    const f = ch.arp[k % ch.arp.length];
    const acc = (k === 0 || k === 4) ? 1.0 : 0.72;
    const vel = acc * (0.055 + rnd() * 0.02);
    pluck(f, 2.4, vel, at, 0.32 + rnd() * 0.36, 0.75);
  }

  // 极轻的沙锤，只在主体段，给一点呼吸
  if (body) {
    for (let k = 0; k < 8; k++) {
      const at = t0 + k * 0.5 + 0.25;
      const start = Math.floor(at * SR), len = Math.floor(0.05 * SR);
      let lp = 0;
      for (let j = 0; j < len && start + j < N; j++) {
        const e = Math.exp(-j / SR * 60);
        lp += (rnd() * 2 - 1 - lp) * 0.55;
        const v = lp * e * 0.012;
        L[start + j] += v; R[start + j] += v * 0.9;
      }
    }
  }
}

/* ---------- 一层很薄的和声垫，托住木吉他 ---------- */
const padCh = { F: [174.61, 261.63], C: [196.00, 261.63], Dm: [220.00, 261.63], Bb: [174.61, 233.08] };
for (let i = 0; i < N; i++) {
  const s = i / SR;
  const ci = Math.floor(s / BAR) % PR.length;
  const lt = s % BAR;
  const env = Math.min(1, lt / 1.4) * Math.min(1, (BAR - lt) / 1.6) * 0.03;
  let v = 0;
  for (const f of padCh[PR[ci]]) v += Math.sin(2 * Math.PI * f * lt) + Math.sin(4 * Math.PI * f * lt) * 0.1;
  L[i] += v * env * 0.9;
  R[i] += v * env * 1.05;
}

/* ---------- 转场重音：一声闷响 + 一点纸面刷声 ---------- */
const thump = (t0, f, a) => {
  const start = Math.floor(t0 * SR), len = Math.floor(0.8 * SR);
  for (let k = 0; k < len && start + k < N; k++) {
    const t = k / SR;
    const env = Math.exp(-t * 7.0) * (1 - Math.exp(-t * 180));
    const v = Math.sin(2 * Math.PI * f * t * (1 - t * 0.15)) * env * a;
    L[start + k] += v; R[start + k] += v * 0.94;
  }
};
const brush = (t0, dur, a) => {
  const start = Math.floor(t0 * SR), len = Math.floor(dur * SR);
  let lp = 0;
  for (let k = 0; k < len && start + k < N; k++) {
    const e = Math.exp(-k / SR * (3.4 / dur));
    lp += (rnd() * 2 - 1 - lp) * 0.4;
    const v = lp * e * a;
    L[start + k] += v; R[start + k] += v * 0.85;
  }
};
for (const t of [10, 27, 40, 56, 66, 76, 86, 97]) {
  thump(t, t === 66 ? 55 : 72, t === 66 ? 0.24 : 0.13);
  brush(t, 0.3, t === 66 ? 0.16 : 0.055);
}

/* ---------- 混响 ---------- */
for (const d of [0.107, 0.173, 0.241, 0.327, 0.431, 0.523]) {
  const n = Math.floor(d * SR);
  for (let i = n; i < N; i++) { L[i] += L[i - n] * 0.12; R[i] += R[i - n] * 0.12; }
}

/* ---------- 归一 + 首尾包络 ---------- */
let peak = 1e-9;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const g = 0.58 / peak;
const fi = 2.4 * SR, fo = 4.8 * SR;
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8);
buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  const env = Math.min(1, i / fi) * Math.min(1, (N - i) / fo);
  const l = Math.max(-1, Math.min(1, L[i] * g * env));
  const r = Math.max(-1, Math.min(1, R[i] * g * env));
  buf.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(r * 32767), 46 + i * 4);
}
fs.writeFileSync(OUT, buf);
console.log('folk bgm ok', (buf.length / 1048576).toFixed(1) + 'MB', DUR + 's');
