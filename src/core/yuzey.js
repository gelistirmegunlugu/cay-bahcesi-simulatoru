// Uzaklık alanından (SDF) pürüzsüz ağ: organik gövdeler için "surface nets"
import * as THREE from 'three';

export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const elips = (x, y, z, cx, cy, cz, rx, ry, rz) => { x -= cx; y -= cy; z -= cz; const a = Math.hypot(x / rx, y / ry, z / rz), b = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz)); return b < 1e-9 ? -Math.min(rx, ry, rz) : a * (a - 1) / b; };
export const koni = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => { const dx = bx - ax, dy = by - ay, dz = bz - az; let t = ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - ra - (rb - ra) * t; };

export function sdfAg(f, [x0, y0, z0], [x1, y1, z1], h) {
  const nx = Math.ceil((x1 - x0) / h / 4) * 4 + 1, ny = Math.ceil((y1 - y0) / h / 4) * 4 + 1, nz = Math.ceil((z1 - z0) / h / 4) * 4 + 1, sxy = nx * ny, D = new Float32Array(sxy * nz).fill(NaN), r = h * 2 * 1.7321 * 1.5;
  for (let k = 0; k < nz - 1; k += 4) for (let j = 0; j < ny - 1; j += 4) for (let i = 0; i < nx - 1; i += 4) {
    const c = f(x0 + (i + 2) * h, y0 + (j + 2) * h, z0 + (k + 2) * h), bos = Math.abs(c) > r;
    for (let c2 = k; c2 <= k + 4; c2++) for (let b = j; b <= j + 4; b++) for (let a = i; a <= i + 4; a++) { const q = a + b * nx + c2 * sxy; if (bos) { if (D[q] !== D[q]) D[q] = c; } else if (D[q] !== D[q] || Math.abs(D[q]) > r - h * 3.4) D[q] = f(x0 + a * h, y0 + b * h, z0 + c2 * h); }
  }
  const id = new Int32Array(sxy * nz).fill(-1), P = [], X = []; const K = [0, 1, nx, nx + 1, sxy, sxy + 1, sxy + nx, sxy + nx + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = i + j * nx + k * sxy; let m = 0; for (let c = 0; c < 8; c++) if (D[q + K[c]] < 0) m |= 1 << c; if (m === 0 || m === 255) continue; let px = 0, py = 0, pz = 0, n = 0;
    for (const [a, b] of E) { if (((m >> a) & 1) === ((m >> b) & 1)) continue; const da = D[q + K[a]], t = da / (da - D[q + K[b]]); px += (a & 1) + ((b & 1) - (a & 1)) * t; py += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; pz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    id[q] = P.length / 3; P.push(x0 + (i + px / n) * h, y0 + (j + py / n) * h, z0 + (k + pz / n) * h);
  }
  const dort = (a, b, c, d, t) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (t) X.push(a, b, c, a, c, d); else X.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const q = i + j * nx + k * sxy, s = D[q] < 0; if (s !== D[q + 1] < 0) dort(id[q - nx - sxy], id[q - sxy], id[q], id[q - nx], s); if (s !== D[q + nx] < 0) dort(id[q - 1 - sxy], id[q - 1], id[q], id[q - sxy], s); if (s !== D[q + sxy] < 0) dort(id[q - 1 - nx], id[q - nx], id[q], id[q - 1], s);
  }
  // yüzeye tam otur ve normali alandan al
  const n = P.length / 3, pos = new Float32Array(P), nor = new Float32Array(n * 3), e = h * 0.35;
  for (let i = 0; i < n; i++) { let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], gx = 0, gy = 0, gz = 0; for (let t = 0; t < 2; t++) { gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (t === 0) { const d = Math.max(-h * 0.5, Math.min(h * 0.5, f(x, y, z))); x -= gx * d; y -= gy * d; z -= gz * d; } } pos.set([x, y, z], i * 3); nor.set([gx, gy, gz], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(X); return g;
}
