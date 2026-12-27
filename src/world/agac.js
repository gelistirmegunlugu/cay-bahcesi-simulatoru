import * as THREE from 'three';
import { rng, cubuk, silindir, birlestir, boya, lerp, smooth, loft } from '../core/geo.js';
import { M } from '../core/malzeme.js';

class Kartlar { // yaprak/ibre kartları
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  ekle(o, d, yan, L, W, nor, k0, k1, sari = 0) {
    const b = this.p.length / 3;
    for (const [t, s] of [[0, -1], [0, 1], [1, -1], [1, 1]]) {
      this.p.push(o.x + d.x * L * t + yan.x * W * s / 2, o.y + d.y * L * t + yan.y * W * s / 2, o.z + d.z * L * t + yan.z * W * s / 2);
      this.n.push(nor.x, nor.y, nor.z); this.u.push((s + 1) / 2, t); const k = t ? k1 : k0; this.c.push(k * (1 + sari * 0.35), k * (1 + sari * 0.12), k * (1 - sari * 0.2));
    }
    this.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
const UP = new THREE.Vector3(0, 1, 0);

export function camGeo({ tohum = 1, h = 14, r = 3.4, rt = 0.3, taban = 3.2, sik = 1, kart = 1.35 }) {
  const R = rng(tohum), K = new Kartlar(), dal = [];
  const egim = R.r(-0.3, 0.3), eg = (y) => egim * Math.sin(y / h * 2.4);
  const rows = []; for (let i = 0; i <= 18; i++) { const y = h * i / 18, rr = rt * (1 - i / 18 * 0.93) * (1 + 0.75 * Math.exp(-y * 2.1)), row = []; for (let j = 0; j < 16; j++) { const a = j / 16 * 6.2832, q = rr * (1 + 0.07 * Math.sin(a * 5 + tohum) + (y < 0.6 ? 0.18 * Math.sin(a * 4 + 1) * (1 - y / 0.6) : 0)); row.push([eg(y) + Math.cos(a) * q, y - 0.15, Math.sin(a) * q]); } rows.push(row); }
  const gov = loft(rows, { kapali: true, ters: true }); { const uv = gov.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6.2832 * rt * 1.2, uv.getY(i) * h); }
  dal.push(boya(gov, 0xffffff));
  // altta kuru kırık dallar
  for (let i = 0; i < 9; i++) { const y = R.r(taban * 0.45, taban), a = R.r(0, 6.28), L = R.r(0.25, 0.9); dal.push(boya(cubuk([eg(y), y, 0], [eg(y) + Math.cos(a) * L, y + R.r(-0.1, 0.15), Math.sin(a) * L], 0.022, 5), 0x9a8a7a)); }
  let y = taban;
  while (y < h - 0.3) {
    const t = (y - taban) / (h - taban), n = Math.round(lerp(7, 4, t)), a0 = R.r(0, 6.28);
    const L0 = r * Math.pow(1 - t, 0.78) * (0.72 + 0.28 * smooth(0, 0.14, t)) + 0.28;
    for (let i = 0; i < n; i++) {
      const a = a0 + i / n * 6.283 + R.r(-0.25, 0.25), L = L0 * R.r(0.72, 1.12), dus = lerp(-0.16, 0.42, t) + R.r(-0.08, 0.08);
      const rad = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), b = new THREE.Vector3(eg(y), y, 0);
      const nokta = (s) => b.clone().addScaledVector(rad, L * s).add(new THREE.Vector3(0, L * (dus * s + 0.17 * s * s), 0));
      dal.push(boya(cubuk(b.toArray(), nokta(0.55).toArray(), Math.max(0.014, 0.05 * L / 3), 5), 0xb0a090), boya(cubuk(nokta(0.55).toArray(), nokta(0.98).toArray(), Math.max(0.008, 0.026 * L / 3), 4), 0xb0a090));
      const adim = 0.46 / sik, ns = Math.max(2, Math.ceil(L * 0.82 / adim));
      for (let q = 0; q < ns; q++) {
        const s = lerp(0.2, 0.97, q / (ns - 1)), p = nokta(s), sz = kart * lerp(0.82, 1.08, R()) * lerp(1, 0.62, t);
        for (const rol of [0, 1.05, -1.05]) {
          const yaw = (q & 1 ? 1 : -1) * (s > 0.9 ? 0.1 : R.r(0.35, 1.0)), d = rad.clone().applyAxisAngle(UP, yaw); d.y = dus * 0.6 + R.r(-0.12, 0.22); d.normalize();
          const yan = new THREE.Vector3().crossVectors(d, UP).normalize().applyAxisAngle(d, rol + R.r(-0.3, 0.3));
          const nor = rad.clone().multiplyScalar(0.55).add(new THREE.Vector3(0, 0.75, 0)).addScaledVector(d, 0.2).normalize(), kr = lerp(0.42, 0.95, s) * lerp(0.8, 1.05, t);
          K.ekle(p, d, yan, sz, sz * 0.82, nor, kr * 0.72, kr * 1.28, R() * 0.35);
        }
      }
    }
    y += lerp(0.62, 0.42, t) / Math.sqrt(sik) * R.r(0.85, 1.15);
  }
  for (let i = 0; i < 6; i++) { const a = i * 1.05, d = new THREE.Vector3(Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5).normalize(); K.ekle(new THREE.Vector3(eg(h), h - 0.75, 0), d, new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), 1.1, 0.7, UP, 0.8, 1.2); }
  return { govde: birlestir(dal), ibre: K.geo() };
}
// Fotoğraftaki sedir: katman katman, düzensiz, uzun yatay dallar; üstte yukarı kalkık
export function sedirGeo({ tohum = 1, h = 20, r = 8, rt = 0.7, taban = 3, uzun = [], sik = 1, kart = 1.15 }) {
  const R = rng(tohum), K = new Kartlar(), dal = [], ex = (y) => Math.sin(y / h * 3 + tohum) * 0.22, ez = (y) => Math.cos(y / h * 2.3 + tohum) * 0.16;
  const rows = []; for (let i = 0; i <= 24; i++) { const y = h * i / 24, q = rt * Math.pow(1 - i / 24, 0.85) + 0.025 + rt * 0.45 * Math.exp(-y * 1.5), row = []; for (let j = 0; j < 20; j++) { const a = j / 20 * 6.2832; const n = 1 + 0.08 * Math.sin(a * 6 + y) + (y < 1 ? 0.16 * Math.sin(a * 5 + 1) * (1 - y) : 0); row.push([ex(y) - ex(0) + Math.cos(a) * q * n, y - 0.12, ez(y) - ez(0) + Math.sin(a) * q * n]); } rows.push(row); }
  const gv = loft(rows, { kapali: true, ters: true }), uv = gv.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6.2832 * rt * 1.1, uv.getY(i) * h); dal.push(boya(gv, 0xb8aca0));
  const ek = (p, d, sz, ic, t) => { const yan0 = new THREE.Vector3().crossVectors(d, UP).normalize(); for (const rol of [R.r(-0.25, 0.25), R.r(0.7, 1.1), -R.r(0.7, 1.1)]) { const yan = yan0.clone().applyAxisAngle(d, rol), nor = new THREE.Vector3(p.x, 0, p.z).normalize().multiplyScalar(0.45).add(new THREE.Vector3(0, 0.85, 0)).normalize(), k = lerp(0.36, 0.86, ic) * lerp(0.82, 1.05, t), o = K.c.length; K.ekle(p, d, yan, sz, sz * 0.62, nor, k * 0.75, k * 1.15, 0); for (let q = o; q < K.c.length; q += 3) { K.c[q] *= 0.8; K.c[q + 1] *= 0.93; K.c[q + 2] *= 1.12; } } };
  const kol = (y, a, L, kalk) => {
    const t = (y - taban) / (h - taban), b = new THREE.Vector3(ex(y) - ex(0), y, ez(y) - ez(0)), kiv = R.r(-0.25, 0.25), nk = (s) => { const aa = a + kiv * s * s, q = L * s; return new THREE.Vector3(b.x + Math.cos(aa) * q, y + q * kalk * (1 - 0.55 * s) - 0.045 * L * s * s * (1 - t) + Math.sin(s * 9 + y) * 0.05, b.z + Math.sin(aa) * q); };
    const seg = Math.max(3, Math.round(L / 1.1)); for (let i = 0; i < seg; i++) { const s0 = i / seg, s1 = (i + 1) / seg; dal.push(boya(cubuk(nk(s0).toArray(), nk(s1).toArray(), Math.max(0.012, 0.021 * L * (1 - s0 * 0.88)), 6), 0x9a8c80)); }
    const n = Math.ceil(L * 2.1 * sik); for (let i = 0; i < n; i++) { const s = lerp(0.16, 0.985, (i + R() * 0.6) / n), p = nk(s), il = nk(Math.min(1, s + 0.02)).sub(p).normalize(), sy = i & 1 ? 1 : -1, dy = il.clone().applyAxisAngle(UP, sy * R.r(0.55, 1.15)); dy.y += R.r(-0.08, 0.16); dy.normalize();
      const Lt = Math.min(2.1, 0.34 * L * (1 - s) + 0.45) * R.r(0.6, 1.15), m = Math.max(1, Math.round(Lt / 0.55)); if (Lt > 0.8) dal.push(boya(cubuk(p.toArray(), p.clone().addScaledVector(dy, Lt * 0.8).toArray(), 0.011, 4), 0x8a7c70)); for (let q = 0; q < m; q++) ek(p.clone().addScaledVector(dy, q * 0.52), dy, kart * R.r(0.8, 1.12) * lerp(1, 0.72, t), Math.min(1, 0.25 + s * 0.6 + q * 0.12), t); if (i % 3 === 0) ek(p, il, kart, s, t); }
  };
  let y = taban, say = 0; while (y < h - 0.5) { const t = (y - taban) / (h - taban), n = t < 0.85 ? R.i(2, 4) : 3, L0 = r * (Math.pow(1 - t, 0.72) * 0.86 + 0.07); for (let i = 0; i < n; i++) { const g = R(); kol(y + R.r(-0.25, 0.25), say++ * 2.399 + R.r(-0.4, 0.4), L0 * (g > 0.86 ? R.r(1.15, 1.38) : R.r(0.55, 1.0)), lerp(0.03, 0.75, t ** 1.4) + R.r(-0.05, 0.1)); } y += lerp(0.72, 0.42, t) * R.r(0.75, 1.3) / Math.sqrt(sik); }
  for (const [yy, a, L, k] of uzun) kol(yy, a, L, k);
  for (let i = 0; i < 7; i++) { const a = i * 0.9; ek(new THREE.Vector3(ex(h) - ex(0), h - 0.8, ez(h) - ez(0)), new THREE.Vector3(Math.cos(a) * 0.45, 1, Math.sin(a) * 0.45).normalize(), 1.1, 0.8, 1); }
  return { govde: birlestir(dal), ibre: K.geo() };
}
export function yaprakliGeo({ tohum = 1, h = 9, r = 3, kavak = false }) {
  const R = rng(tohum), K = new Kartlar(), dal = [boya(cubuk([0, -0.2, 0], [0, h * (kavak ? 0.9 : 0.62), 0], kavak ? 0.16 : 0.2, 8), kavak ? 0xe8e2d0 : 0xffffff)];
  if (!kavak) for (let i = 0; i < 7; i++) { const a = i * 0.9, y = h * 0.38; dal.push(boya(cubuk([0, y, 0], [Math.cos(a) * r * 0.6, y + h * 0.26, Math.sin(a) * r * 0.6], 0.07, 5), 0xffffff)); }
  const n = kavak ? 170 : 230, c = new THREE.Vector3(0, kavak ? h * 0.56 : h * 0.66, 0), s = new THREE.Vector3(kavak ? r * 0.36 : r, kavak ? h * 0.46 : h * 0.36, kavak ? r * 0.36 : r);
  for (let i = 0; i < n; i++) {
    const u = new THREE.Vector3(R.r(-1, 1), R.r(-1, 1), R.r(-1, 1)).normalize(), q = Math.cbrt(R.r(0.25, 1)); if (kavak) { const w = 1 - Math.abs(u.y) ** 3 * 0.5; u.x *= w; u.z *= w; }
    const p = u.clone().multiply(s).multiplyScalar(q).add(c), d = new THREE.Vector3(R.r(-1, 1), R.r(-0.6, 1), R.r(-1, 1)).normalize(), yan = new THREE.Vector3(R(), R(), R()).cross(d).normalize(), sz = kavak ? 1.3 : R.r(1.4, 2.1), k = lerp(0.42, 1.2, smooth(-0.9, 0.9, u.y) * 0.65 + q * 0.35);
    K.ekle(p.addScaledVector(d, -sz / 2), d, yan, sz, sz, u.clone().multiplyScalar(0.8).add(new THREE.Vector3(0, 0.4, 0)).normalize(), k * 0.92, k * 1.06, R() * 0.5);
  }
  return { govde: birlestir(dal), ibre: K.geo() };
}
export function agacMesh(g, mat = M.ibre) {
  const grp = new THREE.Group(), a = new THREE.Mesh(g.govde, M.kabuk), b = new THREE.Mesh(g.ibre, mat);
  for (const m of [a, b]) { m.castShadow = m.receiveShadow = true; grp.add(m); } return grp;
}
export function agacSuru(sahne, g, mat, yerler, golge = false) { // [x,y,z,olcek,donus]
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (const [geo, mt] of [[g.govde, M.kabuk], [g.ibre, mat]]) {
    const im = new THREE.InstancedMesh(geo, mt, yerler.length);
    yerler.forEach(([x, y, z, s, r], i) => { m4.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(UP, r), new THREE.Vector3(s, s, s)); im.setMatrixAt(i, m4); });
    im.castShadow = golge; im.receiveShadow = false; im.layers.set(1); im.computeBoundingSphere(); sahne.add(im);
  }
}

export function citBitkisi(L, en, h, tohum = 1) { // budanmış şimşir çit
  const R = rng(tohum + 90), K = new Kartlar(), n = Math.round(L * 260);
  for (let i = 0; i < n; i++) { const f = R(), z = R.r(-L / 2, L / 2); let x, y, nx, ny; if (f < 0.4) { x = R.r(-en / 2, en / 2); y = h + R.r(-0.04, 0.05); nx = 0; ny = 1; } else { const s = R() < 0.5 ? -1 : 1; x = s * (en / 2 + R.r(-0.05, 0.04)); y = R.r(0.04, h); nx = s; ny = 0.35; }
    const d = new THREE.Vector3(R.r(-1, 1), R.r(-0.2, 1), R.r(-1, 1)).normalize(), yan = new THREE.Vector3(R(), R(), R()).cross(d).normalize(), sz = R.r(0.2, 0.32), k = lerp(0.35, 1.05, y / h); K.ekle(new THREE.Vector3(x, y, z).addScaledVector(d, -sz / 2), d, yan, sz, sz, new THREE.Vector3(nx, ny, 0).normalize(), k * 0.8, k, R() * 0.4); }
  return K.geo();
}
