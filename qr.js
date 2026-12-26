/* 주소를 QR 그림으로 바꾼다. 외부 도구 없이 직접 만들었다(바이트 방식, 오류 보정 M, 20버전까지).
   qrMatrix(글, 마스크)는 참·거짓 표를, qrSvg(글)는 SVG를 돌려준다. 너무 길면 null */
const QE = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26], QB = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
function qrMatrix(text, only) {
  const data = new TextEncoder().encode(text);
  const raw = v => { let r = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v > 6) r -= 36; } return r >> 3; };
  let v = 1; while (v < 21 && (raw(v) - QE[v] * QB[v]) * 8 < 4 + (v < 10 ? 8 : 16) + data.length * 8) v++;
  if (v > 20) return null;
  const cap = raw(v) - QE[v] * QB[v], bits = [], put = (n, len) => { for (let i = len - 1; i >= 0; i--) bits.push(n >>> i & 1); };
  put(4, 4); put(data.length, v < 10 ? 8 : 16); data.forEach(b => put(b, 8));
  put(0, Math.min(4, cap * 8 - bits.length)); put(0, (8 - bits.length % 8) % 8);
  for (let p = 0xEC; bits.length < cap * 8; p ^= 0xEC ^ 0x11) put(p, 8);
  const cw = Array.from({length: cap}, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8).join(''), 2));
  // 오류 보정 부호
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >>> 7) * 0x11D; z ^= (y >>> i & 1) * x; } return z; };
  const div = Array(QE[v]).fill(0); div[QE[v] - 1] = 1;
  for (let i = 0, root = 1; i < QE[v]; i++, root = mul(root, 2)) for (let j = 0; j < div.length; j++) div[j] = mul(div[j], root) ^ (div[j + 1] || 0);
  const rem = d => { const r = div.map(() => 0); d.forEach(b => { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => r[i] ^= mul(c, f)); }); return r; };
  const nb = QB[v], short = nb - raw(v) % nb, len = Math.floor(raw(v) / nb) - QE[v], blocks = [];
  for (let i = 0, k = 0; i < nb; i++) { const d = cw.slice(k, k += len + (i < short ? 0 : 1)); blocks.push([d, rem(d)]); }
  const out = []; for (let i = 0; i <= len; i++) blocks.forEach(b => i < b[0].length && out.push(b[0][i])); for (let i = 0; i < QE[v]; i++) blocks.forEach(b => out.push(b[1][i]));
  // 그리기
  const n = v * 4 + 17, m = Array.from({length: n}, () => Array(n).fill(false)), fixed = m.map(r => r.slice());
  const set = (x, y, on) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = !!on; fixed[y][x] = true; } };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4); }
  if (v > 1) {
    const a = Math.floor(v / 7) + 2, step = Math.ceil((n - 13) / (a * 2 - 2)) * 2, pos = [6]; for (let p = n - 7; pos.length < a; p -= step) pos.splice(1, 0, p);
    pos.forEach((cx, i) => pos.forEach((cy, j) => { if (!(i === 0 && j === 0 || i === 0 && j === a - 1 || i === a - 1 && j === 0)) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
  }
  const format = k => {
    let r = k; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 0x537;
    const b = (k << 10 | r) ^ 0x5412, bit = i => b >>> i & 1;
    for (let i = 0; i < 6; i++) set(8, i, bit(i)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i)); set(8, n - 8, 1);
  };
  format(0);
  if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >>> 11) * 0x1F25; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const x = n - 11 + i % 3, y = Math.floor(i / 3); set(x, y, b >>> i & 1); set(y, x, b >>> i & 1); } }
  let k = 0;
  for (let right = n - 1; right > 0; right -= 2) { if (right === 6) right = 5; for (let t = 0; t < n; t++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1 & 2) === 0 ? n - 1 - t : t; if (!fixed[y][x] && k < out.length * 8) { m[y][x] = !!(out[k >> 3] >>> 7 - (k & 7) & 1); k++; } } }
  const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  const flip = f => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixed[y][x] && !f(x, y)) m[y][x] = !m[y][x]; };
  const score = () => { let s = 0, dark = 0; const run = at => { for (let i = 0; i < n; i++) for (let j = 1, c = 1; j < n; j++) { c = at(i, j) === at(i, j - 1) ? c + 1 : 1; if (c === 5) s += 3; else if (c > 5) s++; } }; run((i, j) => m[i][j]); run((i, j) => m[j][i]); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { dark += m[y][x]; if (x && y && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x] && m[y][x] === m[y - 1][x - 1]) s += 3; } return s + Math.floor(Math.abs(dark / n / n * 20 - 10)) * 10; };
  let best = only ?? 0; if (only === undefined) { let low = Infinity; MASK.forEach((f, i) => { flip(f); format(i); const s = score(); if (s < low) { low = s; best = i; } flip(f); }); }
  flip(MASK[best]); format(best);
  return m;
}
function qrSvg(text) {
  const m = qrMatrix(text); if (!m) return '';
  const n = m.length + 8;
  return `<svg class="qr" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="QR 코드"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path d="${m.flatMap((r, y) => r.map((on, x) => on ? `M${x + 4} ${y + 4}h1v1h-1z` : '')).join('')}"/></svg>`;
}
