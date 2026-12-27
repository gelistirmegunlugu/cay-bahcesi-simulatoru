// Gişe, dev semaver, masalar, poligon çadırı, havuz, otopark
import * as THREE from 'three';
import { Takim, rng, kutu, kalas, silindir, cubuk, loft, boya, lerp, smooth, yuvarlak, torna, boru, birlestir } from '../core/geo.js';
import { M } from '../core/malzeme.js';
import { tabela, tuval, potikare } from '../core/dokular.js';
import * as Y from './layout.js';
import { citBitkisi } from './agac.js';
import { bardakGeo, tabakGeo, servisMalzeme } from './masa.js';

const E = (T) => (m, ...a) => { T.ekle(M[m], ...a); };
export { masalarKur } from './masa.js';
export function levha(sahne, w, h, tex, p, ry, isikli = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: isikli ? 0xffffff : 0, emissiveMap: isikli ? tex : null, emissiveIntensity: isikli }));
  m.position.set(...p); m.rotation.y = ry; sahne.add(m); return m;
}
function duvar(e, mat, x, z, eksen, L, H, y0, t, delik = []) { // delikli ahşap duvar
  const ys = [...new Set([0, H, ...delik.flatMap(d => [d.y0, d.y1])])].sort((a, b) => a - b);
  for (let i = 0; i < ys.length - 1; i++) {
    const a = ys[i], b = ys[i + 1], m = (a + b) / 2, xs = delik.filter(d => m > d.y0 && m < d.y1).sort((p, q) => p.a - q.a); let c = 0; const seg = [];
    for (const d of xs) { if (d.a > c) seg.push([c, d.a]); c = d.b; } if (c < L) seg.push([c, L]);
    for (const [s0, s1] of seg) { const w = s1 - s0, g = eksen === 'x' ? kutu(w, b - a, t) : kutu(t, b - a, w), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) + s0, uv.getY(k) + a);
      const o = (s0 + s1) / 2; e(mat, g, eksen === 'x' ? [x + o, y0 + m, z] : [x, y0 + m, z + o]); }
  }
}

export function giseKur(sahne, carp) {
  servisMalzeme(); const G = Y.GISE, T = new Takim(), e = E(T), r = rng(9), y0 = G.zemin, { x0, x1, z0, z1, h } = G;
  const P2 = { a: 0.75, b: 3.55, y0: 1.0, y1: 2.15 }, P1 = { a: 4.95, b: 6.55, y0: 1.0, y1: 2.05 }, K = { a: G.d - 1.55, b: G.d - 0.6, y0: 0, y1: 2.05 };
  e('beton', kutu(G.w + 0.3, 0.3, G.d + 0.3), [G.x, -0.02, G.z]); e('masaTahta', kutu(G.w, 0.03, G.d), [G.x, y0 - 0.012, G.z]);
  duvar(e, 'ahsap', x0, z0, 'x', G.w, h, y0, 0.09, [P2, P1]); duvar(e, 'ahsap', x0, z1, 'x', G.w, h, y0, 0.09, [{ a: 2.6, b: 4.4, y0: 1.2, y1: 2.0 }]);
  duvar(e, 'ahsap', x0, z0, 'z', G.d, h, y0, 0.09, [K]); duvar(e, 'ahsap', x1, z0, 'z', G.d, h, y0, 0.09);
  // beyaz-yeşil köşe ve pencere pervazları
  const Ye = 0x2f6b46; for (const x of [x0, x1]) for (const z of [z0, z1]) e('boya', kutu(0.16, h, 0.16), [x, y0 + h / 2, z], undefined, 1, Ye);
  const perv = (p, z, s) => { const a = x0 + p.a, b = x0 + p.b, w = b - a; e('boya', kutu(w + 0.2, 0.1, 0.15), [(a + b) / 2, y0 + p.y1 + 0.05, z], undefined, 1, Ye); for (const x of [a - 0.05, b + 0.05]) e('boya', kutu(0.1, p.y1 - p.y0, 0.15), [x, y0 + (p.y0 + p.y1) / 2, z], undefined, 1, Ye); if (s) { e('masaTahta', kalas(w + 0.34, 0.045, 0.52), [(a + b) / 2, y0 + p.y0, z - 0.14]); for (const x of [a + 0.15, b - 0.15]) e('kereste', kalas(0.05, 0.05, 0.36), [x, y0 + p.y0 - 0.16, z - 0.18], [0.8, 0, 0]); } };
  perv(P2, z0, 1); perv(P1, z0, 1); perv({ a: 2.6, b: 4.4, y0: 1.2, y1: 2.0 }, z1); e('boya', kutu(1.9, 0.08, 0.15), [x0 + 3.5, y0 + 1.18, z1], undefined, 1, Ye); e('cam', kutu(1.8, 0.8, 0.01), [x0 + 3.5, y0 + 1.6, z1]); e('boya', kutu(0.05, 0.8, 0.06), [x0 + 3.5, y0 + 1.6, z1], undefined, 1, Ye);
  for (const z of [z0 + K.a - 0.05, z0 + K.b + 0.05]) e('boya', kutu(0.15, 2.1, 0.1), [x0, y0 + 1.05, z], undefined, 1, Ye); e('boya', kutu(0.15, 0.1, 1.15), [x0, y0 + 2.1, z0 + (K.a + K.b) / 2], undefined, 1, Ye); e('beton', kutu(0.5, 0.1, 1.2), [x0 - 0.35, 0.03, z0 + (K.a + K.b) / 2]);
  // bilet camı: ortası yuvarlak delikli
  { const s = new THREE.Shape(); s.moveTo(-0.8, 0); s.lineTo(-0.19, 0); s.absarc(0, 0, 0.19, Math.PI, 0, true); s.lineTo(0.8, 0); s.lineTo(0.8, 1.05); s.lineTo(-0.8, 1.05); const c = new THREE.Path(); c.absarc(0, 0.5, 0.09, 0, 6.3); s.holes.push(c); e('cam', new THREE.ShapeGeometry(s, 20), [x0 + (P1.a + P1.b) / 2, y0 + P1.y0 + 0.02, z0]); }
  // çatı
  const sa = 0.95, eg = 0.42, yari = G.d / 2 + sa, L = yari / Math.cos(eg), ty = y0 + h + 0.02;
  for (const s of [-1, 1]) { const cy = ty + Math.tan(eg) * (G.d / 2) - Math.tan(eg) * yari / 2 + 0.06; e('kiremit', kutu(G.w + 1.3, 0.07, L), [G.x, cy + 0.05, G.z + s * yari / 2], [s * eg, s > 0 ? 0 : Math.PI, 0].map((v, i) => i === 0 ? eg * (s > 0 ? 1 : 1) : v)); e('kereste', kalas(G.w + 1.2, 0.03, L - 0.05), [G.x, cy - 0.01, G.z + s * yari / 2], [s * eg, 0, 0]);
    for (let i = 0; i <= 9; i++) e('kereste', kalas(0.07, 0.11, L - 0.1), [x0 - 0.5 + i * (G.w + 1) / 9, cy - 0.075, G.z + s * yari / 2], [s * eg, 0, 0]);
    e('boya', kutu(G.w + 1.34, 0.2, 0.04), [G.x, ty + Math.tan(eg) * (G.d / 2 - yari) + 0.06, G.z + s * yari], undefined, 1, Ye); }
  for (let i = 0; i < 24; i++) e('kiremit', silindir(0.13, 0.13, 0.4, 10), [x0 - 0.5 + i * (G.w + 1) / 23, ty + Math.tan(eg) * G.d / 2 + 0.1, G.z], [0, 0, 1.55]);
  for (const x of [x0, x1]) { const s = new THREE.Shape(); s.moveTo(-G.d / 2, 0); s.lineTo(G.d / 2, 0); s.lineTo(0, Math.tan(eg) * G.d / 2); const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }); g.rotateY(Math.PI / 2); e('ahsap', g, [x - 0.04, ty - 0.02, G.z]); }
  e('mat', kutu(G.w, 0.02, G.d), [G.x, ty, G.z], undefined, 1, 0xd8cbb2);
  // iç: tezgâh, dondurma dolabı, raflar
  const tz = z0 + 0.42; e('kereste', kalas(1.9, 0.05, 0.6), [x0 + 5.75, y0 + 0.93, tz]); e('ahsap', kutu(1.9, 0.9, 0.04), [x0 + 5.75, y0 + 0.46, tz + 0.27]);
  { const cx = x0 + 1.55; e('boyaMetal', yuvarlak(1.45, 0.92, 0.72, 0.04), [cx, y0 + 0.47, z0 + 0.5], undefined, 1, 0xf2f4f5); e('krom', kutu(1.47, 0.03, 0.74), [cx, y0 + 0.92, z0 + 0.5]); const re = [0xfff3cf, 0x5a3220, 0xe8668a, 0x8fc36b, 0xf0a63a, 0xb9d9ef, 0xf5e36b, 0x9a2f4a];
    for (let i = 0; i < 8; i++) { const x = cx - 0.51 + (i % 4) * 0.34, z = z0 + 0.34 + Math.floor(i / 4) * 0.32; e('krom', torna([[0.13, 0], [0.135, 0.03], [0.128, 0.03], [0.125, 0]], 20), [x, y0 + 0.93, z]); const g = new THREE.SphereGeometry(0.125, 20, 10, 0, 6.3, 0, 1.57); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getZ(k), p.getX(k)); p.setY(k, p.getY(k) * (0.5 + 0.12 * Math.sin(a * 5 + i))); } g.computeVertexNormals(); e('mat', g, [x, y0 + 0.93, z], undefined, 1, re[i]); }
    for (let i = 0; i < 14; i++) e('mat', silindir(0.028, 0.006, 0.13, 12, true), [x0 + 2.55 + (i % 7) * 0.05, y0 + 1.09 + Math.floor(i / 7) * 0.03, z0 + 0.62 + Math.floor(i / 7) * 0.06], [0, 0, 0], 1, 0xd99a4e); }
  e('kereste', kalas(1.1, 0.05, 0.62), [x0 + 2.95, y0 + 0.93, z0 + 0.45]); e('ahsap', kutu(1.1, 0.9, 0.04), [x0 + 2.95, y0 + 0.46, z0 + 0.74]);
  for (let i = 0; i < 15; i++) { const x = x0 + 2.62 + (i % 5) * 0.075, z = z0 + 0.04 - Math.floor(i / 5) * 0.075; e('cam', bardakGeo(), [x, y0 + 1.024, z]); }
  for (let i = 0; i < 12; i++) e('tabak', tabakGeo(), [x0 + 3.2, y0 + 1.024 + i * 0.006, z0 - 0.05], [0, i, 0]);
  for (let k = 0; k < 3; k++) { const y = y0 + 1.0 + k * 0.42; e('kereste', kalas(2.4, 0.03, 0.3), [x0 + 1.3, y, z1 - 0.2]); for (let i = 0; i < 26; i++) { const x = x0 + 0.22 + (i % 13) * 0.17, z = z1 - 0.13 - Math.floor(i / 13) * 0.12; if (k === 0) e('cam', bardakGeo(), [x, y + 0.016, z]); else if (i < 13) { if (r() < 0.8) e('plastik', kutu(0.12, r.r(0.17, 0.27), 0.08), [x, y + 0.12, z1 - 0.18], [0, r.r(-0.1, 0.1), 0], 1, r.s([0xb4202a, 0xd9a21b, 0x1f6d3c, 0x1d4c8c, 0xe8e0cc])); } } }
  e('kereste', silindir(0.17, 0.17, 0.04, 20), [x0 + 5.75, y0 + 0.5, z0 + 1.15]); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; e('celik', cubuk([x0 + 5.75 + Math.cos(a) * 0.1, y0 + 0.48, z0 + 1.15 + Math.sin(a) * 0.1], [x0 + 5.75 + Math.cos(a) * 0.2, y0, z0 + 1.15 + Math.sin(a) * 0.2], 0.012)); }
  e('boyaMetal', yuvarlak(0.36, 0.13, 0.26, 0.015), [x0 + 6.35, y0 + 1.02, tz], undefined, 1, 0x2e5a3a); for (let i = 0; i < 3; i++) { e('mat', silindir(0.05, 0.05, 0.035, 20), [x0 + 5.18 + i * 0.12, y0 + 0.975, tz + 0.02], undefined, 1, [0xe04848, 0xf0c33a, 0x3f86d8][i]); }
  e('neonBeyaz', silindir(0.018, 0.018, 1.2, 10), [G.x, y0 + h - 0.1, G.z - 0.6], [0, 0, 1.57]); e('boya', kutu(1.3, 0.04, 0.09), [G.x, y0 + h - 0.05, G.z - 0.6], undefined, 1, 0xf2f2ee);
  // eski radyo
  e('masaTahta', yuvarlak(0.42, 0.25, 0.17, 0.03), [x0 + 4.35, y0 + 1.16, z0 + 0.45]); e('mat', kutu(0.22, 0.17, 0.01), [x0 + 4.27, y0 + 1.16, z0 + 0.36], undefined, 1, 0xc9b27a); for (const k of [0, 1]) e('pirinc', silindir(0.022, 0.022, 0.02, 14), [x0 + 4.48, y0 + 1.11 + k * 0.09, z0 + 0.355], [1.57, 0, 0]); e('kereste', kalas(1.35, 0.05, 0.42), [x0 + 4.25, y0 + 1.0, z0 + 0.36]); e('krom', cubuk([x0 + 4.5, y0 + 1.28, z0 + 0.48], [x0 + 4.75, y0 + 1.75, z0 + 0.5], 0.003, 5));
  sahne.add(T.kur());
  // bayrak
  const by = tuval(384, 256, (g, w, hh) => { g.fillStyle = '#e30a17'; g.fillRect(0, 0, w, hh); const cy = hh / 2, u = hh; g.fillStyle = '#fff'; g.beginPath(); g.arc(u * 0.5, cy, u * 0.25, 0, 7); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.arc(u * 0.5625, cy, u * 0.2, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); const sx = u * 0.8208, R1 = u * 0.125; for (let i = 0; i < 10; i++) { const a = Math.PI + i * Math.PI / 5, R = i & 1 ? R1 * 0.382 : R1; g[i ? 'lineTo' : 'moveTo'](sx + Math.cos(a) * R, cy + Math.sin(a) * R); } g.fill(); });
  const bg = new THREE.PlaneGeometry(1.2, 0.8, 16, 6), bm = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ map: by, side: THREE.DoubleSide, roughness: 0.8 })), dr = new Takim(); bm.position.set(x1 + 0.45 + 0.62, 5.6, z0 - 0.6); bm.castShadow = true; sahne.add(bm); dr.ekle(M.krom, silindir(0.025, 0.03, 6.1, 10), [x1 + 0.45, 3.05, z0 - 0.6]); dr.ekle(M.pirinc, new THREE.SphereGeometry(0.05, 12, 8), [x1 + 0.45, 6.12, z0 - 0.6]); sahne.add(dr.kur()); carp.push({ x: x1 + 0.45, z: z0 - 0.6, r: 0.08 });
  // tabelalar
  levha(sahne, 4.4, 0.72, tabela(1400, 230, 'Çay Bahçesi', { zemin: '#7a1f1f' }), [G.x, y0 + h + 0.13, z0 - 1.0], Math.PI, 0.12);
  levha(sahne, 1.5, 0.3, tabela(640, 128, 'BİLET GİŞESİ', { zemin: '#12406b', yazi: '#fff', font: 'Rubik', boy: 0.5, cerceve: '#fff' }), [x0 + 5.75, y0 + 2.12, z0 - 1.02], Math.PI, 0.1);
  levha(sahne, 2.3, 0.3, tabela(980, 128, 'ÇAY  •  DONDURMA', { zemin: '#1e5c37', yazi: '#fff7d6', font: 'Rubik', boy: 0.5 }), [x0 + 2.15, y0 + 2.12, z0 - 1.02], Math.PI, 0.1);
  levha(sahne, 0.95, 1.05, tuval(480, 530, (g, w, hh) => { g.fillStyle = '#20352a'; g.fillRect(0, 0, w, hh); g.strokeStyle = '#a8723c'; g.lineWidth = 18; g.strokeRect(9, 9, w - 18, hh - 18); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '46px Lobster'; g.fillText('Fiyat Listesi', w / 2, 72); g.font = '500 31px Rubik'; [['Jeton', '10 ₺'], ['  Çarpışan Araba', '1 jeton'], ['  Poligon', '1 jeton'], ['  Su Balonu', '1 jeton'], ['Dondurma', '8 ₺'], ['Çay', '5 ₺']].forEach(([a, b], i) => { const y = 142 + i * 62; g.textAlign = 'left'; g.fillText(a, 38, y); g.textAlign = 'right'; g.fillText(b, w - 38, y); }); }), [x0 + 4.25, y0 + 1.72, z0 - 0.055], Math.PI);
  // kapı (menteşeli)
  const kp = new THREE.Group(), kt = new Takim(); kt.ekle(M.kereste, kalas(0.045, 2.0, 0.93), [0, 1.0, 0.465]); for (const y of [0.35, 1.65]) kt.ekle(M.boya, kutu(0.06, 0.1, 0.85), [0, y, 0.465], undefined, 1, Ye); kt.ekle(M.boya, kutu(0.058, 0.1, 1.45), [0, 1, 0.465], [0.98, 0, 0], 1, Ye); for (const s of [-1, 1]) kt.ekle(M.pirinc, new THREE.SphereGeometry(0.03, 12, 8), [s * 0.05, 1.0, 0.85]); kp.add(kt.kur()); kp.position.set(x0, y0, z0 + K.a + 0.01); sahne.add(kp);
  levha(kp, 0.5, 0.14, tabela(360, 100, 'PERSONEL', { zemin: '#f1ead8', yazi: '#222', font: 'Rubik', boy: 0.5, cerceve: '#222', golge: false }), [-0.034, 1.5, 0.465], -Math.PI / 2);
  // çarpışma
  const t = 0.08; carp.push({ x0: x0 - t, x1: x1 + t, z0: z0 - 0.3, z1: z0 + 0.86 }, { x0: x0 - t, x1: x1 + t, z0: z1 - 0.36, z1: z1 + t }, { x0: x1 - t, x1: x1 + t, z0, z1 }, { x0: x0 - t, x1: x0 + t, z0, z1: z0 + K.a }, { x0: x0 - t, x1: x0 + t, z0: z0 + K.b, z1 });
  const kc = { x0: x0 - t, x1: x0 + t, z0: z0 + K.a, z1: z0 + K.b }; carp.push(kc);
  let ac = 0, hedef = 0;
  return {
    pencere1: new THREE.Vector3(x0 + 5.75, 1.35, z0 - 0.2), pencere2: new THREE.Vector3(x0 + 2.15, 1.35, z0 - 0.2), kapi: new THREE.Vector3(x0, 1.2, z0 + (K.a + K.b) / 2),
    gorevli: [x0 + 5.75, y0, z0 + 1.15], cayci: [x0 + 2.1, y0, z0 + 1.35], radyo: new THREE.Vector3(x0 + 4.3, 1.4, z0 + 0.4),
    kapiAcik: () => hedef > 0, kapiDegis() { hedef = hedef ? 0 : 1; kc.acik = !!hedef; },
    guncelle(dt, z) { ac += (hedef - ac) * Math.min(1, dt * 5); kp.rotation.y = -ac * 1.75; const p = bg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 0.6; p.setZ(i, Math.sin(x * 5 - z * 5) * 0.09 * x); } p.needsUpdate = true; bg.computeVertexNormals(); },
  };
}

// --- Dev Türk semaveri: banyo kazanı sobasının semaver hâli
export function semaverKur(sahne, carp) {
  const T = new Takim(), e = E(T), { x, z } = Y.SEMAVER, r = rng(4);
  T.it([x, 0, z]);
  // tuğla kaide
  for (let k = 0; k < 3; k++) { const R = 1.42 - k * 0.0, n = 30; for (let i = 0; i < n; i++) { const a = (i + (k & 1) * 0.5) / n * 6.2832; e('beton', yuvarlak(0.28, 0.105, 0.14, 0.012, 1), [Math.cos(a) * R, 0.055 + k * 0.115, Math.sin(a) * R], [0, -a + Math.PI / 2, 0], 1, new THREE.Color(0xb5583c).multiplyScalar(0.8 + r() * 0.5)); } }
  e('beton', silindir(1.37, 1.37, 0.34, 40), [0, 0.17, 0], undefined, 1, 0x9a8f82); e('beton', torna([[0, 0.352], [1.5, 0.352], [1.52, 0.34], [1.5, 0.325]], 40), [0, 0, 0], undefined, 1, 0xc9c0b0);
  // ayaklar + ocak gövdesi (döküm soba)
  for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785; e('dokum', boru([[Math.cos(a) * 0.6, 0.62, Math.sin(a) * 0.6], [Math.cos(a) * 0.74, 0.5, Math.sin(a) * 0.74], [Math.cos(a) * 0.7, 0.36, Math.sin(a) * 0.7], [Math.cos(a) * 0.82, 0.355, Math.sin(a) * 0.82]], 0.045, 12, 8)); }
  e('dokum', torna([[0, 0.5], [0.6, 0.5], [0.7, 0.53], [0.72, 0.58], [0.68, 0.62], [0.68, 1.22], [0.73, 1.26], [0.73, 1.33], [0.66, 1.37], [0, 1.37]], 48));
  for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; if (Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.42) continue; e('dokum', kutu(0.03, 0.5, 0.05), [Math.cos(a) * 0.685, 0.92, Math.sin(a) * 0.685], [0, -a, 0]); }
  // ateş kapağı (güneye bakar): içte kor, yarı açık kapak
  e('kor', yuvarlak(0.38, 0.3, 0.05, 0.03), [0, 0.95, 0.68]); for (let i = 0; i < 5; i++) e('dokum', silindir(0.012, 0.012, 0.3, 6), [-0.15 + i * 0.075, 0.95, 0.715]); e('dokum', yuvarlak(0.5, 0.05, 0.1, 0.02), [0, 1.13, 0.68]); e('dokum', yuvarlak(0.5, 0.05, 0.1, 0.02), [0, 0.77, 0.68]); for (const s of [-1, 1]) e('dokum', yuvarlak(0.05, 0.4, 0.1, 0.02), [s * 0.23, 0.95, 0.68]);
  T.it([-0.25, 0.95, 0.74], [0, -2.0, 0]); e('dokum', yuvarlak(0.46, 0.36, 0.035, 0.02), [0.23, 0, 0]); e('pirinc', boru([[0.36, 0.06, 0.02], [0.36, 0.05, 0.07], [0.36, -0.05, 0.07], [0.36, -0.06, 0.02]], 0.011, 12, 6)); T.cek();
  e('dokum', yuvarlak(0.42, 0.12, 0.12, 0.02), [0, 0.6, 0.68]); e('pirinc', new THREE.SphereGeometry(0.025, 12, 8), [0, 0.6, 0.76]);
  // bakır kazan
  e('bakir', torna([[0.64, 1.37], [0.7, 1.42], [0.735, 1.55], [0.75, 1.9], [0.75, 2.5], [0.735, 2.85], [0.7, 2.98], [0.6, 3.08], [0.42, 3.15], [0.24, 3.18]], 64).translate(0, 0, 0)); 
  for (const y of [1.5, 2.2, 2.9]) { e('pirinc', torna([[0.735, y - 0.045], [0.768, y - 0.04], [0.774, y], [0.768, y + 0.04], [0.735, y + 0.045]], 64)); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; e('pirinc', new THREE.SphereGeometry(0.013, 7, 5), [Math.cos(a) * 0.773, y, Math.sin(a) * 0.773]); } }
  // kulplar
  for (const s of [-1, 1]) { e('pirinc', boru([[s * 0.74, 2.62, 0], [s * 0.93, 2.72, 0], [s * 1.0, 2.55, 0], [s * 0.93, 2.36, 0], [s * 0.74, 2.42, 0]], 0.026, 28, 10)); e('kereste', silindir(0.036, 0.036, 0.17, 12), [s * 0.995, 2.55, 0]); }
  // baca + üst halka raf (demlikler)
  e('pirinc', torna([[0.24, 3.17], [0.3, 3.2], [0.27, 3.26], [0.19, 3.3], [0.185, 3.62]], 40)); e('celik', silindir(0.15, 0.15, 1.9, 24), [0, 4.5, 0], undefined, 1, 0x6d6a66); for (const y of [3.9, 4.5, 5.1]) e('celik', torna([[0.15, y - 0.02], [0.162, y], [0.15, y + 0.02]], 24)); e('celik', torna([[0, 5.86], [0.3, 5.66], [0.31, 5.64], [0, 5.76]], 24)); for (let i = 0; i < 3; i++) { const a = i * 2.09; e('celik', cubuk([Math.cos(a) * 0.145, 5.4, Math.sin(a) * 0.145], [Math.cos(a) * 0.2, 5.7, Math.sin(a) * 0.2], 0.008, 5)); }
  e('pirinc', torna([[0.42, 3.4], [0.64, 3.4], [0.66, 3.415], [0.66, 3.45], [0.645, 3.45], [0.64, 3.425], [0.42, 3.425], [0.42, 3.4]], 48)); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; e('pirinc', cubuk([Math.cos(a) * 0.46, 3.13, Math.sin(a) * 0.46], [Math.cos(a) * 0.54, 3.4, Math.sin(a) * 0.54], 0.012, 6)); e('pirinc', cubuk([Math.cos(a) * 0.18, 3.41, Math.sin(a) * 0.18], [Math.cos(a) * 0.44, 3.41, Math.sin(a) * 0.44], 0.01, 6)); }
  const demlik = (px, py, pz, s, ren, ry) => { T.it([px, py, pz], [0, ry, 0], s); e('porselen', torna([[0, 0], [0.085, 0], [0.12, 0.03], [0.142, 0.08], [0.135, 0.13], [0.095, 0.175], [0.07, 0.185]], 28), undefined, undefined, undefined, ren); e('porselen', torna([[0.076, 0.183], [0.06, 0.205], [0.02, 0.222], [0.012, 0.235], [0.02, 0.25], [0, 0.26]], 24), undefined, undefined, undefined, ren); const g = boru([[0.12, 0.07, 0], [0.18, 0.09, 0], [0.205, 0.15, 0], [0.24, 0.19, 0]], 0.02, 16, 10); e('porselen', g, undefined, undefined, undefined, ren); e('porselen', boru([[-0.1, 0.165, 0], [-0.19, 0.17, 0], [-0.205, 0.1, 0], [-0.13, 0.05, 0]], 0.012, 16, 8), undefined, undefined, undefined, ren); e('porselen', torna([[0.143, 0.07], [0.1445, 0.08], [0.143, 0.09]], 28), undefined, undefined, undefined, 0xc8323a); T.cek(); };
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.6; demlik(Math.cos(a) * 0.53, 3.427, Math.sin(a) * 0.53, 0.82, [0xf5efe2, 0x2d5fa8, 0xf5efe2, 0xb8322f, 0xf5efe2][i], -a); }
  // dört musluk
  const mus = []; for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785; T.it([Math.cos(a) * 0.74, 1.72, Math.sin(a) * 0.74], [0, -a, 0]); e('pirinc', torna([[0, 0], [0.06, 0], [0.06, 0.012], [0.03, 0.02], [0.026, 0.1], [0, 0.1]], 20).rotateZ(-1.57)); e('pirinc', boru([[0.08, 0, 0], [0.2, 0.005, 0], [0.26, -0.03, 0], [0.265, -0.11, 0]], 0.02, 20, 10)); e('pirinc', silindir(0.033, 0.033, 0.09, 14), [0.15, 0.03, 0]); e('pirinc', silindir(0.009, 0.009, 0.06, 8), [0.15, 0.095, 0]); e('pirinc', yuvarlak(0.03, 0.016, 0.13, 0.008), [0.15, 0.125, 0]); T.cek(); mus.push(new THREE.Vector3(x + Math.cos(a) * 1.0, 1.6, z + Math.sin(a) * 1.0)); }
  e('pirinc', torna([[0.76, 1.34], [1.14, 1.34], [1.16, 1.36], [1.16, 1.41], [1.145, 1.41], [1.135, 1.365], [0.76, 1.365]], 56)); for (let i = 0; i < 8; i++) { const a = i * 0.785; e('dokum', cubuk([Math.cos(a) * 0.7, 1.1, Math.sin(a) * 0.7], [Math.cos(a) * 1.08, 1.335, Math.sin(a) * 1.08], 0.014, 6)); }
  // termometre / basınç saati
  e('pirinc', silindir(0.1, 0.1, 0.05, 28), [0, 2.52, 0.77], [1.57, 0, 0]); e('mat', silindir(0.085, 0.085, 0.004, 28), [0, 2.52, 0.797], [1.57, 0, 0], 1, 0xfaf6e8); e('mat', kutu(0.006, 0.07, 0.003), [0.018, 2.545, 0.801], [0, 0, -0.6], 1, 0xc01818); for (let i = 0; i < 9; i++) { const a = i * 0.52 - 0.5; e('mat', kutu(0.004, 0.014, 0.002), [Math.cos(a) * 0.072, 2.52 + Math.sin(a) * 0.072, 0.8], [0, 0, a - 1.57], 1, 0x222222); }
  T.cek();
  // odun yığını ve kütük
  for (let k = 0; k < 4; k++) for (let i = 0; i < 6 - k; i++) { const g = silindir(0.075, 0.08, 0.6, 9), px = x + 2.05, pz = z + 0.5 - (6 - k) * 0.08 + i * 0.165; e('kabuk', g, [px, 0.08 + k * 0.142, pz], [r() * 6, 0, 1.57]); for (const s of [-1, 1]) e('mat', silindir(0.07, 0.07, 0.006, 9), [px + s * 0.301, 0.08 + k * 0.142, pz], [0, 0, 1.57], 1, 0xd8a868); }
  e('kabuk', silindir(0.24, 0.27, 0.42, 14), [x + 1.95, 0.21, z - 1.1]); e('mat', silindir(0.235, 0.235, 0.01, 14), [x + 1.95, 0.422, z - 1.1], undefined, 1, 0xd2a266); e('kereste', silindir(0.016, 0.02, 0.7, 8), [x + 2.13, 0.66, z - 1.1], [0, 0, -0.75]); e('celik', yuvarlak(0.19, 0.03, 0.12, 0.01), [x + 1.93, 0.45, z - 1.1], [0, 0, -0.75]);
  sahne.add(T.kur()); carp.push({ x, z, r: 1.58 }, { x: x + 2.05, z: z + 0.1, r: 0.5 }, { x: x + 1.95, z: z - 1.1, r: 0.3 });
  const isik = new THREE.PointLight(0xff7a2a, 4, 9, 1.8); isik.position.set(x, 1.0, z + 1.25); sahne.add(isik);
  return { konum: new THREE.Vector3(x, 1.7, z), baca: new THREE.Vector3(x, 5.75, z), buhar: new THREE.Vector3(x, 3.75, z), musluk: mus, guncelle(dt, t) { const f = 0.75 + Math.sin(t * 11) * 0.12 + Math.sin(t * 23.7) * 0.1; isik.intensity = 4.5 * f; M.kor.emissiveIntensity = 2.6 * f; } };
}

export function poligonKur(sahne, carp) {
  const P = Y.POLIGON, T = new Takim(), e = E(T), cx = (P.x0 + P.x1) / 2, w = P.x1 - P.x0, hd = 2.35, r = rng(31);
  // fotoğraftaki gibi: önde beyaz, arkada turuncu ince borular; bel hizasında korkuluk
  const TUR = 0xe8622a, BEY = 0xe9e6de;
  for (const x of [P.x0, P.x1]) for (const z of [P.z0, P.z1]) { e('boyaMetal', silindir(0.038, 0.038, hd + 0.1, 14), [x, hd / 2, z], undefined, 1, z === P.z0 ? BEY : TUR); carp.push({ x, z, r: 0.12 }); }
  const kor = 0.93; for (const x of [P.x0, P.x1]) { e('boyaMetal', cubuk([x, kor, P.z0], [x, kor, P.z1], 0.022), undefined, undefined, undefined, x === P.x0 ? TUR : BEY); carp.push({ x0: x - 0.06, x1: x + 0.06, z0: P.z0, z1: P.z1 }); } for (const z of [P.z0, P.z1]) e('boyaMetal', cubuk([P.x0, kor, z], [P.x1, kor, z], 0.022), undefined, undefined, undefined, BEY);
  // yarım silindir branda: tepe şeridi krem, yanlar turuncu; kasnaklar arasında sarkık
  const m = 72, R = w / 2 + 0.05, KY = 0.94, bol = 4, z0 = P.z0 - 0.12, z1 = P.z1 + 0.12, sag = (z) => Math.sin((z - z0) / (z1 - z0) * Math.PI * bol) ** 2 * 0.2;
  const yay = (a, z, k = 1) => { const q = Math.sin(a), s = sag(z) * q ** 2.2 + Math.sin(z * 9 + a * 5) * 0.006 * q; return [cx - Math.cos(a) * (R * k - sag(z) * 0.1 * q), hd + q * R * KY * k - s, z]; };
  const parca = (a0, a1, mat, renk) => { const rows = []; for (let i = 0; i <= m; i++) { const z = lerp(z0, z1, i / m), row = []; for (let j = 0; j <= 12; j++) row.push(yay(lerp(a0, a1, j / 12), z)); rows.push(row); } const g = loft(rows, {}), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * R * (a1 - a0), uv.getY(k) * (z1 - z0)); e(mat, g, undefined, undefined, undefined, renk); };
  const A0 = 1.02; parca(0, A0, 'turuncuBranda'); parca(Math.PI - A0, Math.PI, 'turuncuBranda'); parca(A0, Math.PI - A0, 'kremBranda');
  // dalgalı turuncu saçak: dört kenar
  const sacak = (f, n, ad) => { const r = []; for (let k = 0; k <= 4; k++) r.push(Array.from({ length: n + 1 }, (_, i) => { const u = i / n, [x, z, nx, nz] = f(u), d = 0.3 + 0.075 * Math.abs(Math.sin(u * Math.PI * ad)) ** 0.8, v = k / 4; return [x + nx * (0.02 + 0.03 * v * Math.sin(u * ad * 6.28)), hd + 0.02 - v * d, z + nz * (0.02 + 0.03 * v * Math.sin(u * ad * 6.28))]; })); const g = loft(r, {}), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * n * 0.1, uv.getY(k) * 0.35); e('turuncuBranda', g); };
  for (const s of [-1, 1]) sacak(u => [cx + s * R, lerp(z0, z1, u), s, 0], 150, 24); for (const [z, s] of [[z0, -1], [z1, 1]]) sacak(u => [lerp(cx - R, cx + R, u), z, 0, s], 60, 9);
  // alın bezi: turuncu kemer çerçeve, beyaz zemin, bordo yazı
  const alinDoku = (yazili) => tuval(1400, 700, (g) => { g.fillStyle = '#e2602a'; g.fillRect(0, 0, 1400, 700); g.save(); g.beginPath(); g.ellipse(700, 640, 612, 566, 0, Math.PI, 0); g.closePath(); g.clip(); g.fillStyle = '#ece9e6'; g.fillRect(0, 0, 1400, 700); const q = rng(4); for (let i = 0; i < 26; i++) { const x = q() * 1400, b = q.r(20, 90), gr = g.createLinearGradient(x, 0, x + b, 0); gr.addColorStop(0, 'rgba(90,95,110,0)'); gr.addColorStop(0.5, `rgba(90,95,110,${q() * 0.13})`); gr.addColorStop(1, 'rgba(90,95,110,0)'); g.fillStyle = gr; g.fillRect(x, 0, b, 700); }
    if (yazili) { g.textAlign = 'center'; g.textBaseline = 'alphabetic'; for (const [t, y, px, gen] of [['HAVALI TÜFEK', 318, 118, 640], ['ATIŞ POLİGONU', 500, 128, 790]]) { g.font = `700 ${px}px Rubik`; const o = Math.min(1, gen / g.measureText(t).width); g.save(); g.translate(700, y); g.scale(o, 1.12); g.fillStyle = 'rgba(60,10,20,.35)'; g.fillText(t, 5, 6); g.fillStyle = '#8c1f38'; g.fillText(t, 0, 0); g.restore(); }
      // iki yanda nişancı silueti
      for (const s of [-1, 1]) { g.save(); g.translate(700 + s * 500, 452); g.scale(-s * 1.05, 1.05); g.fillStyle = '#9a2a40'; g.beginPath(); g.arc(0, -92, 19, 0, 7); g.fill(); g.beginPath(); g.moveTo(-24, -70); g.lineTo(20, -70); g.lineTo(22, 4); g.lineTo(30, 96); g.lineTo(10, 96); g.lineTo(-2, 20); g.lineTo(-14, 96); g.lineTo(-34, 96); g.lineTo(-24, 4); g.fill(); g.strokeStyle = '#9a2a40'; g.lineCap = 'round'; g.lineWidth = 13; g.beginPath(); g.moveTo(-14, -58); g.lineTo(26, -42); g.lineTo(48, -72); g.stroke(); g.lineWidth = 7; g.strokeStyle = '#d9682e'; g.beginPath(); g.moveTo(-6, -66); g.lineTo(84, -88); g.stroke(); g.restore(); } }
    g.restore(); });
  for (const [z, ry, y] of [[z0 - 0.012, Math.PI, true], [z1 + 0.012, 0, true]]) { const n = 40, pos = [], uv = [], ix = []; for (let i = 0; i <= n; i++) for (let k = 0; k <= 10; k++) { const a = i / n * Math.PI, X = Math.cos(a) * R, Y2 = Math.sin(a) * R * KY * k / 10; pos.push(X, Y2, 0.03 * Math.sin(X * 6) * Math.sin(k / 10 * Math.PI)); uv.push(0.5 + X / R / 2, 0.04 + Y2 / (R * KY) * 0.955); if (i < n && k < 10) { const o = i * 11 + k; ix.push(o, o + 1, o + 11, o + 1, o + 12, o + 11); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const t = alinDoku(y), ms = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.1 })); ms.position.set(cx, hd, z); ms.rotation.y = ry; ms.castShadow = ms.receiveShadow = true; sahne.add(ms); }
  // iç kasnaklar ve siyah germe ipleri
  for (let i = 0; i <= bol; i++) { const z = lerp(z0, z1, i / bol), pts = []; for (let j = 0; j <= 16; j++) pts.push(yay(j / 16 * Math.PI, z, 0.985)); e('celik', boru(pts, 0.016, 32, 6)); }
  for (const x of [P.x0, P.x1]) e('celik', cubuk([x, hd, P.z0], [x, hd, P.z1], 0.022));
  for (const [ax, az, bx, bz] of [[P.x0, P.z0, P.x0 - 1.5, P.z0 + 3.0], [P.x1, P.z0, P.x1 + 1.5, P.z0 + 3.0], [P.x0, P.z1, P.x0 - 1.4, P.z1 - 2.6], [P.x1, P.z1, P.x1 + 1.4, P.z1 - 2.6]]) { e('mat', cubuk([ax, hd, az], [bx, 0.03, bz], 0.011, 6), undefined, undefined, undefined, 0x14110f); e('celik', silindir(0.012, 0.012, 0.3, 6), [bx, 0.08, bz], [0.3, 0, 0]); }
  // alçak çit bitkisi (şimşir)
  for (const [x, z, ry, L2] of [[P.x1 + 2.3, 6.4, 0, 12.5], [P.x0 - 1.15, P.z0 - 0.75, Math.PI / 2, 1.9], [P.x1 + 1.35, P.z0 - 0.75, Math.PI / 2, 2.2]]) { const c = citBitkisi(L2, 0.62, 0.68, Math.round(x)); const ms = new THREE.Mesh(c, M.yaprak); ms.position.set(x, 0, z); ms.rotation.y = ry; ms.castShadow = ms.receiveShadow = true; sahne.add(ms); const yy = ry ? [L2 / 2, 0.35] : [0.35, L2 / 2]; carp.push({ x0: x - yy[0], x1: x + yy[0], z0: z - yy[1], z1: z + yy[1] }); }
  // atış tezgâhı
  const tz = P.z0 + 0.55; e('masaTahta', kalas(w - 0.5, 0.06, 0.62), [cx, 0.97, tz]); e('ahsap', kutu(w - 0.6, 0.92, 0.05), [cx, 0.47, tz - 0.24]); for (const s of [-1, 0, 1]) e('kereste', kalas(0.08, 0.94, 0.5), [cx + s * (w / 2 - 0.35), 0.47, tz]);
  carp.push({ x0: P.x0 + 0.2, x1: P.x1 - 0.2, z0: tz - 0.32, z1: tz + 0.32 });
  const tuf = tufekTakimi(); for (const s of [-1.5, 1.5]) { const q = tuf.kur(); q.position.set(cx + s, 1.05, tz); q.rotation.set(0, Math.PI, Math.PI / 2 * 0.98); sahne.add(q); }
  e('boyaMetal', silindir(0.05, 0.05, 0.035, 18), [cx + 0.75, 1.018, tz + 0.1], undefined, 1, 0x2f5fae); e('dokum', silindir(0.046, 0.046, 0.01, 18), [cx + 0.75, 1.034, tz + 0.1]);
  // balon panosu
  const bz = P.z1 - 0.9; e('ahsap', kutu(w - 0.7, 2.25, 0.05), [cx, 1.5, bz], undefined, 1, 0x88a0b4); for (const s of [-1, 1]) { e('kereste', kalas(0.1, 2.75, 0.1), [cx + s * (w / 2 - 0.35), 1.37, bz + 0.05]); e('kereste', kalas(0.07, 1.9, 0.07), [cx + s * (w / 2 - 0.35), 0.85, bz + 0.6], [-0.6, 0, 0]); } e('kereste', kalas(w - 0.5, 0.09, 0.09), [cx, 2.66, bz]); e('kereste', kalas(w - 0.5, 0.09, 0.09), [cx, 0.36, bz]);
  carp.push({ x0: P.x0 + 0.2, x1: P.x1 - 0.2, z0: bz - 0.2, z1: bz + 1.2 });
  // ödül rafı: peluslar
  e('kereste', kalas(0.4, 0.04, 2.0), [P.x1 - 0.32, 1.35, tz + 1.8]); e('kereste', kalas(0.4, 0.04, 2.0), [P.x1 - 0.32, 0.75, tz + 1.8]); for (const z of [0.85, 2.75]) e('kereste', kalas(0.38, 1.4, 0.04), [P.x1 - 0.32, 0.7, tz + z]);
  for (let i = 0; i < 8; i++) { T.it([P.x1 - 0.34, i < 4 ? 1.37 : 0.77, tz + 1.05 + (i % 4) * 0.5], [0, -Math.PI / 2 + r.r(-0.3, 0.3), 0]); pelus(e, r.s([0xa8703a, 0xf0b0c0, 0xe8dcc0, 0x6a8fc8, 0xd05050])); T.cek(); }
  sahne.add(T.kur());
  return { atici: new THREE.Vector3(cx, 0, P.z0 - 0.35), tezgah: new THREE.Vector3(cx, 1.1, tz), pano: { x: cx, y: 1.5, z: bz - 0.03, w: w - 0.9, h: 2.1 }, tufek: tuf };
}
function pelus(e, c) { const s = (r, p, k = [1, 1, 1], q = c) => e('mat', new THREE.SphereGeometry(r, 14, 10), p, undefined, k, q); s(0.1, [0, 0.1, 0], [1, 1.1, 0.9]); s(0.085, [0, 0.265, 0.01]); for (const a of [-1, 1]) { s(0.032, [a * 0.065, 0.335, 0]); s(0.036, [a * 0.11, 0.14, 0.03], [1, 1.5, 1]); s(0.042, [a * 0.07, 0.04, 0.09], [1, 1, 1.5]); s(0.0105, [a * 0.03, 0.285, 0.083], undefined, 0x111111); } s(0.038, [0, 0.245, 0.07], [1, 0.8, 0.8], 0xf3e6cc); s(0.012, [0, 0.256, 0.102], undefined, 0x1a1010); s(0.065, [0, 0.105, 0.045], undefined, 0xf3e6cc); }

export function tufekTakimi() { // kırma havalı tüfek. namlu -z yönüne bakar
  const kur = (parcali = false) => {
    const A = new Takim(), B = new Takim(), a = E(A), b = E(B);
    const kes = (z, w, h, y) => { const row = []; for (let i = 0; i < 16; i++) { const t = i / 16 * 6.283, c = Math.cos(t), s = Math.sin(t); row.push([Math.sign(c) * Math.abs(c) ** 0.75 * w, y + Math.sign(s) * Math.abs(s) ** 0.75 * h, z]); } return row; };
    a('masaTahta', loft([kes(0.44, 0.017, 0.062, -0.066), kes(0.43, 0.021, 0.066, -0.064), kes(0.3, 0.022, 0.052, -0.05), kes(0.2, 0.019, 0.032, -0.035), kes(0.13, 0.018, 0.026, -0.03), kes(0.06, 0.021, 0.03, -0.022), kes(-0.1, 0.023, 0.026, -0.02), kes(-0.27, 0.02, 0.02, -0.018), kes(-0.3, 0.014, 0.012, -0.016)], { kapali: true, bas: true, son: true }), undefined, undefined, undefined, 0xb87848); a('lastik', yuvarlak(0.036, 0.128, 0.014, 0.006), [0, -0.066, 0.447], undefined, 1, 0x1a1a1a);
    a('dokum', silindir(0.0165, 0.0165, 0.4, 18), [0, 0.012, -0.08], [1.57, 0, 0]); a('dokum', yuvarlak(0.022, 0.012, 0.02, 0.003), [0, 0.034, -0.03]); for (const s of [-1, 1]) a('dokum', kutu(0.005, 0.009, 0.006), [s * 0.006, 0.043, -0.03]);
    a('dokum', boru([[0, -0.045, 0.14], [0, -0.078, 0.12], [0, -0.078, 0.07], [0, -0.04, 0.045]], 0.0035, 18, 6)); a('dokum', boru([[0, -0.042, 0.1], [0, -0.058, 0.098], [0, -0.068, 0.088]], 0.003, 8, 6));
    b('dokum', silindir(0.0085, 0.0095, 0.46, 16), [0, 0, -0.23], [1.57, 0, 0]); b('dokum', yuvarlak(0.026, 0.03, 0.05, 0.005), [0, 0, -0.01]); b('dokum', silindir(0.012, 0.012, 0.045, 14), [0, 0, -0.445], [1.57, 0, 0]); b('dokum', kutu(0.0025, 0.017, 0.01), [0, 0.02, -0.445]);
    const g = new THREE.Group(), n = B.kur(), gv = A.kur(); n.position.set(0, 0.012, -0.29); g.add(gv, n); g.userData.namlu = n; void parcali; return g;
  };
  return { kur };
}

export function havuzKur(sahne, carp) {
  const H = Y.HAVUZ, T = new Takim(), e = E(T), k = H.kenar, cx = (H.x0 + H.x1) / 2, cz = (H.z0 + H.z1) / 2;
  // yere yakın ahşap kasnak üstüne katlanmış mavi branda
  const r = rng(12), c = [[H.x0, H.z0], [H.x1, H.z0], [H.x1, H.z1], [H.x0, H.z1]];
  for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, nx = dz, nz = -dx, n = Math.round(L * 7), kes = [[-0.42, 0.3], [-0.3, 0.7], [-0.16, 0.8], [0.02, 0.82], [0.16, 0.77], [0.24, 0.55], [0.3, 0.28], [0.42, 0.05], [0.62, 0.012]], rows = kes.map(([o, y], q) => Array.from({ length: n + 1 }, (_, j) => { const t = j / n * L, w = q / (kes.length - 1), kr = Math.sin(t * 7.3 + i) * 0.5 + Math.sin(t * 17.1 + q) * 0.35 + Math.sin(t * 3.1) * 0.4, oo = o + kr * 0.035 * smooth(0.45, 1, w) + (q === 8 ? 0.1 * Math.sin(t * 2.3 + i) : 0), kx = j === 0 ? -oo : j === n ? oo : 0; return [a[0] + dx * (t + kx) + nx * oo, y + (q > 0 && q < 8 ? kr * 0.02 : 0), a[1] + dz * (t + kx) + nz * oo]; })), g = loft(rows, {}), uv = g.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * L, uv.getY(q) * 1.4); e('maviBranda', g);
    for (let q = 0; q < L / 1.6; q++) { const t = (q + 0.5) * 1.6; if (t < L) e('krom', new THREE.TorusGeometry(0.022, 0.006, 5, 12).rotateX(1.57), [a[0] + dx * t + nx * 0.02, 0.832, a[1] + dz * t + nz * 0.02]); } }
  // koyu kahve demir korkuluk (biniş yerinde açık)
  const kh = 1.02, FK = 0x3b2620, kor = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2.3)); for (let i = 0; i <= n; i++) { const x = lerp(ax, bx, i / n), z = lerp(az, bz, i / n); e('boyaMetal', kutu(0.055, kh, 0.055), [x, kh / 2, z], undefined, 1, FK); } for (const y of [0.3, 0.64, kh - 0.02]) e('boyaMetal', cubuk([ax, y, az], [bx, y, bz], y > 0.9 ? 0.024 : 0.015, 6), undefined, undefined, undefined, FK); carp.push({ x0: Math.min(ax, bx) - 0.06, x1: Math.max(ax, bx) + 0.06, z0: Math.min(az, bz) - 0.06, z1: Math.max(az, bz) + 0.06 }); };
  const fx0 = H.x0 - 1.25, fx1 = H.x1 + 1.0, fz0 = H.z0 - 1.25, fz1 = H.z1 + 1.75, PP = Y.HAVUZ_PLATFORM; kor(fx0, fz0, fx1, fz0); kor(fx0, fz0, fx0, fz1); kor(fx1, fz0, fx1, fz1); kor(fx0, fz1, PP.x0 - 1.7, fz1); kor(PP.x0 + 0.4, fz1, fx1, fz1);
  // biniş platformu ve basamaklar
  const P = Y.HAVUZ_PLATFORM, w = P.x1 - P.x0, d = P.z1 - P.z0, pz = (P.z0 + P.z1) / 2; for (let i = 0; i < 3; i++) { e('masaTahta', kalas(0.4, 0.04, d), [P.x0 + 0.2 + i * 0.4, 0.2 + i * 0.2, pz]); e('kereste', kalas(0.04, 0.2 + i * 0.2, d - 0.1), [P.x0 + 0.36 + i * 0.4, 0.1 + i * 0.1, pz]); } for (let i = 0; i < 20; i++) e('masaTahta', kalas(0.145, 0.04, d), [P.x0 + 1.28 + i * 0.151, 0.78, pz]); for (const x of [P.x0 + 1.3, P.x1 - 0.1]) for (const z of [P.z0 + 0.1, P.z1 - 0.1]) e('kereste', kalas(0.09, 0.78, 0.09), [x, 0.39, z]);
  for (const x of [P.x0 + 1.3, (P.x0 + 1.3 + P.x1) / 2, P.x1 - 0.05]) e('boyaMetal', silindir(0.022, 0.022, 0.95, 10), [x, 1.27, P.z1 - 0.05], undefined, 1, 0x2a62b0); for (const y of [1.3, 1.73]) e('boyaMetal', cubuk([P.x0 + 1.3, y, P.z1 - 0.05], [P.x1 - 0.05, y, P.z1 - 0.05], 0.022), undefined, undefined, undefined, 0x2a62b0);
  sahne.add(T.kur());
  carp.push({ x0: H.x0 - 0.35, x1: P.x0, z0: H.z0 - 0.4, z1: H.z1 + 0.35 }, { x0: P.x1, x1: H.x1 + 0.4, z0: H.z0 - 0.4, z1: H.z1 + k * 0.7 }, { x0: P.x0, x1: P.x1, z0: H.z0 - 0.4, z1: H.z1 + 0.05 }, { x0: P.x0 + 1.2, x1: P.x1, z0: P.z1 - 0.1, z1: P.z1 });
  const te = tabela(1100, 260, 'Su Balonu', { zemin: '#0d5ca8', yazi: '#ffffff', cerceve: '#9fe0ff', alt: 'WATER BALL' }), D = new Takim(); for (const x of [32.4, 35.4]) { D.ekle(M.boyaMetal, silindir(0.04, 0.04, 2.7, 10), [x, 1.35, H.z1 + 0.75], undefined, 1, 0xf0f0ea); carp.push({ x, z: H.z1 + 0.75, r: 0.08 }); } sahne.add(D.kur()); levha(sahne, 3.2, 0.76, te, [33.9, 2.3, H.z1 + 0.8], 0, 0.12); levha(sahne, 3.2, 0.76, te, [33.9, 2.3, H.z1 + 0.7], Math.PI);
  return { binis: new THREE.Vector3(30, 1.4, H.z1 + 0.3), cx, cz };
}

export function otoparkKur(sahne, carp) {
  const O = Y.OTOPARK, T = new Takim(), e = E(T), yer = [], g = 2.85, r = rng(8);
  // taş duvar dibi: burnu duvara park yerleri + batı kenarı
  for (let i = 0; i < 5; i++) yer.push({ x: 41.1 + i * g, z: O.z1 - 2.7, ry: 0 }); for (let i = 0; i <= 5; i++) e('boya', kutu(0.09, 0.005, 4.3), [41.1 + (i - 0.5) * g, 0.003, O.z1 - 2.5], undefined, 1, 0xbdb8a8);
  for (let i = 0; i < 3; i++) yer.push({ x: O.x0 + 2.8, z: 6.6 + i * g, ry: -Math.PI / 2 });
  // su birikintileri, yağ lekeleri
  for (let i = 0; i < 9; i++) e(i < 4 ? 'islak' : 'mat', new THREE.CircleGeometry(1, 22).rotateX(-1.5708).scale(r.r(0.5, 1.5), 1, r.r(0.3, 0.9)), [r.r(O.x0 + 4, O.x1 - 2), 0.004 + i * 0.0004, r.r(-28, 12)], [0, r() * 3, 0], 1, i < 4 ? 0x3a3f44 : 0x3c3a37);
  e('celik', silindir(0.035, 0.035, 2.9, 10), [40.4, 1.45, -29.6]); carp.push({ x: 40.4, z: -29.6, r: 0.08 }); sahne.add(T.kur());
  const p = tuval(256, 360, (c, w, h) => { c.fillStyle = '#0b4ea2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 9; c.strokeRect(10, 10, w - 20, h - 20); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 210px Rubik'; c.fillText('P', w / 2, 215); c.font = '700 40px Rubik'; c.fillText('OTOPARK', w / 2, 310); }); levha(sahne, 0.75, 1.05, p, [40.4, 2.5, -29.56], 0); levha(sahne, 0.75, 1.05, p, [40.4, 2.5, -29.64], Math.PI);
  return yer;
}
