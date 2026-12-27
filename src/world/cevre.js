// Zemin, patika, parke, çim, ağaçlar, tepeler, çit, lambalar
import * as THREE from 'three';
import { Takim, rng, kutu, kalas, silindir, cubuk, loft, boya, lerp, smooth, yuvarlak, birlestir, torna, boru } from '../core/geo.js';
import { M, zamanU } from '../core/malzeme.js';
import { n1, n2, tabela, tuval } from '../core/dokular.js';
import { A } from '../core/ayar.js';
import * as Y from './layout.js';
import { sedirGeo, yaprakliGeo, agacMesh, agacSuru, citBitkisi } from './agac.js';

export const CIT = { x0: -44, x1: 54, z0: -31.6, z1: 20 };

function serit(curve, w, y, n = 220) { // eğri boyunca uv'si metre olan şerit
  const L = curve.getLength(), rows = [], pts = curve.getSpacedPoints(n), uv = [];
  pts.forEach((p, i) => { const t = curve.getTangentAt(i / n), s = [-t.z, t.x]; rows.push([-1, 0, 1].map(k => [p.x + s[0] * k * w / 2, y, p.z + s[1] * k * w / 2])); for (const k of [0, 0.5, 1]) uv.push(k * w, i / n * L); });
  const g = loft(rows, {}); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const nn = g.attributes.normal; if (nn.getY(4) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.computeVertexNormals(); }
  return g;
}
function bordur(T, pts, r) { // taş bordür blokları
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), n = Math.round(c.getLength() / 0.5);
  for (let i = 0; i < n; i++) { const p = c.getPointAt((i + 0.5) / n), t = c.getTangentAt((i + 0.5) / n); T.ekle('beton', yuvarlak(0.1, 0.16, 0.485, 0.015, 1), [p.x, -0.02, p.z], [0, Math.atan2(t.x, t.z), 0], 1, new THREE.Color().setScalar(0.82 + r() * 0.25)); }
}
export function cevreKur(sahne, carp) {
  const r = rng(42), T = new Takim(), Mx = (n) => n;
  const E = (m, ...a) => T.ekle(M[m], ...a); T.ekleAd = E;
  const TT = { ekle: E };
  // toprak/çim zemini
  const zem = new THREE.Mesh(new THREE.PlaneGeometry(520, 520, 60, 60).rotateX(-Math.PI / 2), M.cimZemin);
  { const p = zem.geometry.attributes.position, uv = zem.geometry.attributes.uv, c = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); uv.setXY(i, x, z); const k = 0.85 + n1(x / 90, z / 90) * 0.4; c.push(k, k, k * 0.95); } zem.geometry.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
  zem.position.y = -0.035; zem.receiveShadow = true; zem.renderOrder = 3; sahne.add(zem);
  // kırmızı parke alanı
  const duz = (m, b, y = 0) => { const w = b.x1 - b.x0, d = b.z1 - b.z0, g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d); E(m, g, [(b.x0 + b.x1) / 2, y, (b.z0 + b.z1) / 2]); };
  duz('parke', Y.PARKE);
  const V = (x, z) => new THREE.Vector3(x, 0, z), hat = (a, b) => [V(...a), V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), V(...b)];
  const pk = Y.PARKE;
  bordur(TT, hat([pk.x0, pk.z0], [-13.5, pk.z0]), r); bordur(TT, hat([-10.9, pk.z0], [Y.MINI.x0, pk.z0]), r); bordur(TT, hat([Y.MINI.x1, pk.z0], [pk.x1, pk.z0]), r); bordur(TT, hat([pk.x0, pk.z0], [pk.x0, pk.z1]), r); bordur(TT, hat([pk.x1, pk.z0], [pk.x1, -3.4]), r); bordur(TT, hat([pk.x0, pk.z1], [Y.GISE.x0, pk.z1]), r); bordur(TT, hat([Y.GISE.x1, pk.z1], [-5.2, pk.z1]), r);
  // patika
  E('mozaik', serit(Y.patikaEgri, Y.PATIKA_W, 0.004)); for (const b of Y.BAGLANTI) duz('mozaik', b, b === Y.BAGLANTI[0] ? 0.001 : 0.002);
  const kenar = (s, atla) => { let seg = []; const segs = []; for (const [i, p] of Y.patikaNoktalar.entries()) { const t = Y.patikaEgri.getTangentAt(i / 160), x = p.x - t.z * s * Y.PATIKA_W / 2, z = p.z + t.x * s * Y.PATIKA_W / 2; if (atla(x, z)) { if (seg.length > 2) segs.push(seg); seg = []; } else if (i % 4 === 0) seg.push(V(x, z)); } if (seg.length > 2) segs.push(seg); segs.forEach(q => bordur(TT, q, r)); };
  kenar(1, (x, z) => z > -19 && (x > -13.7 && x < -10.7 || x > Y.MINI.x0 && x < Y.MINI.x1)); kenar(-1, () => false);
  // otopark, caddeden iniş, kaldırım ve cadde
  duz('asfalt', Y.OTOPARK); duz('asfalt', Y.SERVIS_YOLU); duz('asfalt', { x0: -260, x1: 260, z0: -47, z1: Y.KALDIRIM.z0 }, -0.1); duz('asfalt', { x0: 41, x1: 54, z0: Y.KALDIRIM.z0, z1: -32 }, -0.004);
  const K = Y.KALDIRIM; for (const [x0, x1] of [[-90, 41], [54, 120]]) { duz('kaldirim', { x0, x1, z0: K.z0, z1: K.z1 }, 0.006); for (const [z, w] of [[K.z0, 0.2], [K.z1, 0.14]]) { const n = Math.round((x1 - x0) / 1.0); for (let i = 0; i < n; i++) E('beton', yuvarlak(0.985, 0.2, w, 0.02, 1), [x0 + (i + 0.5) * (x1 - x0) / n, -0.045, z], undefined, 1, new THREE.Color().setScalar(0.95 + r() * 0.2)); } E('sariPlak', kutu(x1 - x0, 0.008, 0.42), [(x0 + x1) / 2, 0.006, K.z0 + 1.55]); }
  for (let x = -120; x < 120; x += 5) E('boya', kutu(2.2, 0.004, 0.13), [x, -0.097, -41.8], undefined, undefined, 0xe6e2d4); for (let i = 0; i < 8; i++) E('boya', kutu(0.5, 0.004, 4.2), [16.4 + i * 0.95, -0.097, -39.2], undefined, undefined, 0xeae7dc);
  // poligon altı toprak
  duz('toprak', { x0: Y.POLIGON.x0 - 0.4, x1: Y.POLIGON.x1 + 0.4, z0: Y.POLIGON.z0 - 2.4, z1: Y.POLIGON.z1 + 0.6 }, -0.008);
  // çit: beyaz-yeşil ahşap
  const citHat = (x0, z0, x1, z1, bosluk = []) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.24), a = Math.atan2(x1 - x0, z1 - z0);
    const bos = (x, z) => bosluk.some(b => x > b[0] && x < b[1]);
    for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t); if (bos(x, z)) continue; const h = 0.95 + r() * 0.03; E('boya', kutu(0.02, h, 0.09), [x, h / 2, z], [0, a, (r() - 0.5) * 0.02], 1, i % 2 ? 0xe9e4d6 : 0x3e7a4c); if (i % 9 === 0) E('kereste', kalas(0.09, 1.1, 0.09), [x, 0.55, z]); }
    const m = Math.round(L / 2); for (let i = 0; i < m; i++) { const t = (i + 0.5) / m, x = lerp(x0, x1, t), z = lerp(z0, z1, t); if (bos(x, z)) continue; for (const y of [0.3, 0.75]) E('kereste', kalas(0.035, 0.07, L / m), [x, y, z], [0, a, 0]); }
  };
  citHat(CIT.x0, CIT.z0, CIT.x0, CIT.z1); citHat(CIT.x0, CIT.z1, Y.DUVAR.x0, CIT.z1);
  sokakKur(sahne, E, carp, r);
  // giriş takı
  { const x = 33, z0 = 0.6, z1 = 4.4; for (const z of [z0, z1]) { E('kereste', kalas(0.2, 3.5, 0.2), [x, 1.75, z]); E('beton', kutu(0.42, 0.4, 0.42), [x, 0.2, z]); carp.push({ x, z, r: 0.28 }); }
    E('kereste', kalas(0.16, 0.16, 4.6), [x, 3.35, 2.5]); E('kereste', kalas(0.12, 0.12, 4.6), [x, 2.5, 2.5]);
    const t = new THREE.MeshStandardMaterial({ map: tabela(1024, 200, 'Çay Bahçesi', { zemin: '#1e4d33' }), roughness: 0.6 }); for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.7), t); m.position.set(x + s * 0.09, 2.93, 2.5); m.rotation.y = s * Math.PI / 2; sahne.add(m); } E('kereste', kalas(0.15, 0.78, 3.7), [x, 2.93, 2.5]); }
  sahne.add(T.kur({ bol: 26 }));

  // --- ağaçlar
  const koy = (o, x, z, rc) => { const m = agacMesh(sedirGeo(o)); m.position.set(x, 0, z); sahne.add(m); carp.push({ x, z, r: rc }); return m; };
  koy({ tohum: 7, h: 22, r: 7.6, rt: 0.66, taban: 3.1, sik: 1.05, uzun: [[4.0, 3.35, 12.5, 0.05], [4.6, 2.75, 10.5, 0.1], [8.2, 3.5, 11, 0.2], [12.5, 3.2, 9.8, 0.45], [15.5, 3.4, 7.6, 0.75], [6.2, 0.2, 7.8, 0.08], [3.7, 4.4, 8.6, 0.04]] }, Y.DEV_CAM.x, Y.DEV_CAM.z, 0.95);
  koy({ tohum: 21, h: 15, r: 4.3, rt: 0.36, taban: 3.3, sik: 1.1 }, Y.GISE_CAMLARI[0].x, Y.GISE_CAMLARI[0].z, 0.5);
  koy({ tohum: 34, h: 13.5, r: 3.9, rt: 0.33, taban: 3.5, sik: 1.1 }, Y.GISE_CAMLARI[1].x, Y.GISE_CAMLARI[1].z, 0.46);
  koy({ tohum: 51, h: 13, r: 5.2, rt: 0.36, taban: 3.0, sik: 1 }, 55.6, -9, 0.5); koy({ tohum: 63, h: 13.5, r: 3.8, rt: 0.32, taban: 2.8, sik: 1.1 }, 38.6, 15.8, 0.45); koy({ tohum: 77, h: 9.5, r: 3.2, rt: 0.24, taban: 1.9, sik: 1.1 }, 30.6, 14.6, 0.35);
  const ortaCam = sedirGeo({ tohum: 3, h: 12, r: 3.8, rt: 0.27, taban: 2.4, sik: 0.7, kart: 1.35 }), ys = [], yk = [], yc = [];
  for (const [x, z, s] of [[-41, -28, 1], [-26, -29.3, 1.05], [-8.5, -29, 0.95], [-41, 0, 1], [-40, 13, 1.15], [-26, 13, 1], [-33, 9, 0.85], [Y.GISE_CAMLARI[2].x, Y.GISE_CAMLARI[2].z, 1.05]]) { yc.push([x, -0.05, z, s, r() * 6]); carp.push({ x, z, r: 0.35 }); }
  agacSuru(sahne, ortaCam, M.ibre, yc, true);
  for (let i = 0; i < 90; i++) { const a = r() * 6.283, R = r.r(62, 130), x = Math.cos(a) * R * 1.1, z = Math.sin(a) * R - 5; if (z < -30 && z > -52 || (x > 40 && z > -20)) continue; (r() < 0.4 ? yk : ys).push([x, -0.1, z, r.r(0.9, 1.7), r() * 6]); }
  for (let x = -100; x < 110; x += r.r(3.2, 4.4)) yk.push([x, -0.1, 33 + r.r(-0.6, 0.6), r.r(1.1, 1.5), r() * 6]);
  for (let x = -60; x < 34; x += r.r(4, 7)) ys.push([x, -0.1, -53 + r.r(-3, 3), r.r(0.9, 1.3), r() * 6]);
  for (let z = -34; z < 18; z += r.r(4, 7)) { ys.push([-50 + r.r(-2, 1), -0.1, z, r.r(0.9, 1.25), r() * 6]); }
  agacSuru(sahne, yaprakliGeo({ tohum: 5, h: 8.5, r: 3 }), M.yaprak, ys); agacSuru(sahne, yaprakliGeo({ tohum: 6, h: 14, r: 3.6, kavak: true }), M.yaprak, yk);

  // --- uzak tepeler (Tokat dağları) ve köy
  { const A = 150, B = 16, rows = [], col = [], c1 = new THREE.Color(0x4f6b34), c2 = new THREE.Color(0x9c8d55), c3 = new THREE.Color(0x2f4a2a), c = new THREE.Color();
    const yuk = (a, q) => { const R = 125 + q * 330, x = Math.cos(a) * R, z = Math.sin(a) * R; return smooth(0, 0.75, q) * (30 + n1(x / 420 + 0.3, z / 420) * 95 + n2(x / 420, z / 420) * 26) * (0.72 + 0.4 * n1(a / 6.2832, 0.2)); };
    for (let i = 0; i <= B; i++) { const row = []; for (let j = 0; j < A; j++) { const a = j / A * 6.2832, q = i / B, R = 125 + q * 330; row.push([Math.cos(a) * R, yuk(a, q) - 0.5, Math.sin(a) * R]); const x = row.at(-1); const o = smooth(0.48, 0.6, n2(x[0] / 300, x[2] / 300)); c.copy(c1).lerp(c2, smooth(0.35, 0.65, n1(x[0] / 260, x[2] / 260))).lerp(c3, o * 0.8); col.push(c.r, c.g, c.b); } rows.push(row); }
    const g = loft(rows, { kapali: true }); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); m.layers.set(1); m.renderOrder = 4; sahne.add(m);
    const K = new Takim(); for (let i = 0; i < 46; i++) { const a = 3.6 + r.r(-0.42, 0.42), q = r.r(0.1, 0.3), R = 125 + q * 330, x = Math.cos(a) * R, z = Math.sin(a) * R, y = yuk(a, q) - 1, w = r.r(7, 11), h = r.r(5, 9); K.it([x, y, z], [0, r() * 3, 0]); K.ekle(M.mat, kutu(w, h, w * 0.8), [0, h / 2, 0], undefined, 1, r.s([0xe8dcc4, 0xd9c7a4, 0xf0ebe0, 0xc9d3c8])); K.ekle(M.mat, new THREE.ConeGeometry(w * 0.76, 2.6, 4), [0, h + 1.3, 0], [0, Math.PI / 4, 0], [1, 1, 0.82], 0x9a4630); K.cek(); }
    const a = 3.62, q = 0.17, R = 125 + q * 330; K.it([Math.cos(a) * R, yuk(a, q) - 1, Math.sin(a) * R]); K.ekle(M.mat, kutu(16, 9, 16), [0, 4.5, 0], undefined, 1, 0xd8d2c0); K.ekle(M.mat, new THREE.SphereGeometry(7.4, 20, 10, 0, 6.3, 0, 1.57), [0, 9, 0], undefined, 1, 0x7f8f95); K.ekle(M.mat, silindir(1.1, 1.3, 30, 12), [11, 15, 0], undefined, 1, 0xe2dccb); K.ekle(M.mat, silindir(1.8, 1.4, 1.2, 12), [11, 23, 0], undefined, 1, 0xd2ccbb); K.ekle(M.mat, new THREE.ConeGeometry(1.4, 7, 12), [11, 33.4, 0], undefined, 1, 0x66757c); K.cek(); sahne.add(K.kur({ golge: false, katman: 1 })); }

  // --- çim tutamları
  const cim = cimKur(sahne), lamba = lambaKur(sahne, carp);
  return { guncelle(kam) { cim(kam); }, lamba };
}
const onYuz = (g) => { const p = g.attributes.position, i = [], x = g.index?.array || Array.from({ length: p.count }, (_, k) => k); for (let k = 0; k < x.length; k += 3) if (Math.min(p.getZ(x[k]), p.getZ(x[k + 1]), p.getZ(x[k + 2])) < 0.058) i.push(x[k], x[k + 1], x[k + 2]); g.setIndex(i); return g; };
function sokakKur(sahne, E, carp, r) { // fotoğraftaki sokak cephesi
  const D = Y.DUVAR, z = D.z;
  // beton bina: sıvalı duvar, pas kırmızısı saçak, sarı demir kapı, demirli pencere
  const wb = D.tas - D.x0, h = 4.3; E('siva', kutu(wb, h, 0.4), [D.x0 + wb / 2, h / 2, z + 0.2]); E('boyaMetal', kutu(wb + 0.3, 0.75, 0.62), [D.x0 + wb / 2, h + 0.3, z + 0.18], undefined, 1, 0x7a2f22); for (let i = 0; i < wb / 0.3; i++) E('boyaMetal', kutu(0.05, 0.75, 0.03), [D.x0 + i * 0.3, h + 0.3, z - 0.14], undefined, 1, 0x6a271c); E('siva', kutu(wb, 0.3, 14), [D.x0 + wb / 2, h, z + 7.2]);
  const kx = 30.2; for (let i = 0; i < 2; i++) { const x = kx + i * 2.5; E('boyaMetal', yuvarlak(2.46, 3.35, 0.07, 0.015, 1), [x, 1.7, z - 0.04], undefined, 1, 0xe3b012); for (let k = 0; k < 10; k++) E('boyaMetal', kutu(0.03, 3.2, 0.02), [x - 1.1 + k * 0.245, 1.7, z - 0.08], undefined, 1, 0xd0a00e); for (const y of [0.15, 1.7, 3.25]) E('boyaMetal', kutu(2.46, 0.07, 0.03), [x, y, z - 0.09], undefined, 1, 0xc99a0c); } E('celik', cubuk([kx + 1.15, 1.3, z - 0.13], [kx + 1.15, 1.75, z - 0.13], 0.014));
  E('boya', kutu(2.1, 1.35, 0.06), [36.6, 1.85, z - 0.03], undefined, 1, 0xeceae2); for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) E('arabaCam', kutu(0.44, 0.56, 0.03), [35.84 + i * 0.5, 1.55 + k * 0.62, z - 0.055]); for (let i = 0; i < 13; i++) E('boya', cubuk([35.62 + i * 0.163, 1.22, z - 0.12], [35.62 + i * 0.163, 2.48, z - 0.12], 0.008, 5), undefined, undefined, undefined, 0xf0eee6);
  E('boyaMetal', yuvarlak(0.95, 2.1, 0.06, 0.01, 1), [34.6, 1.05, z - 0.03], undefined, 1, 0xf0eee6);
  for (const x of [26, 33, 38.6, 44, 50]) { E('celik', silindir(0.03, 0.03, 2.4, 6), [x, h + 1.2, z + 0.5]); if (x > 30 && x < 45) E('celik', yuvarlak(0.5, 0.34, 0.16, 0.03), [x, h + 2.4, z + 0.4], [0.5, 0, 0]); }
  // moloz taş duvar: tek tek taş
  const L = D.x1 - D.tas, ht = 3.7; E('mat', kutu(L, ht, 0.4), [D.tas + L / 2, ht / 2, z + 0.24], undefined, 1, 0x8a8172); for (let y = 0.12; y < ht; y += 0.27) { let x = D.tas + r() * 0.2; while (x < D.x1) { const w = r.r(0.24, 0.62), hh = r.r(0.2, 0.27), k = r.r(1.5, 2.7); E('beton', onYuz(yuvarlak(w - 0.02, hh, 0.16, 0.05, 2)), [x + w / 2, y + r.r(-0.02, 0.02), z + r.r(-0.03, 0.03)], [r.r(-0.06, 0.06), r.r(-0.08, 0.08), r.r(-0.08, 0.08)], 1, new THREE.Color(r.s([0x9a8a74, 0x877a6a, 0xa5937a, 0x78706a, 0x8f7258])).multiplyScalar(k)); x += w; } } E('beton', kutu(L + 0.1, 0.14, 0.6), [D.tas + L / 2, ht + 0.05, z + 0.2], undefined, 1, 0xb0a898); E('boyaMetal', kutu(L, 0.5, 0.3), [D.tas + L / 2, ht + 0.36, z + 0.5], undefined, 1, 0x7a2f22);
  carp.push({ x0: D.x0, x1: D.x1, z0: z - 0.2, z1: z + 0.8 });
  // şimşir çitler (patikanın kuzey kenarı ve havuz çevresi)
  const cit = (x0, z0, x1, z1, h = 0.95, en = 0.75) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), m = new THREE.Mesh(citBitkisi(L, en, h, Math.round(x0 * 3 + z0)), M.yaprak); m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.rotation.y = a; m.castShadow = m.receiveShadow = true; m.layers.set(1); sahne.add(m); E('mat', kutu(en * 0.72, h * 0.82, L - 0.1), [(x0 + x1) / 2, h * 0.41, (z0 + z1) / 2], [0, a, 0], 1, 0x16240f); const n = Math.ceil(L / 0.6); for (let i = 0; i <= n; i++) carp.push({ x: lerp(x0, x1, i / n), z: lerp(z0, z1, i / n), r: en / 2 }); };
  cit(7.2, -20.05, 14.2, -18.5); cit(-3.2, -20.7, 2.8, -20.3); cit(-20, -20.9, -16, -21.3); cit(39.6, -29.5, 39.6, -12.5, 0.8, 0.7); cit(29.4, 17.8, 24.2, 17.8, 0.8, 0.7);
  // caddeye bakan banklar
  for (const x of [-30, -16, 1.5, 11.5]) { const bz = K0 + 0.75; for (let i = 0; i < 4; i++) E('kereste', kalas(1.75, 0.035, 0.095), [x, 0.45, bz - 0.17 + i * 0.112], undefined, 1, 0xd8905a); for (let i = 0; i < 4; i++) E('kereste', kalas(1.75, 0.095, 0.03), [x, 0.6 + i * 0.112, bz + 0.27 + i * 0.026], [0.22, 0, 0], 1, 0xd8905a); for (const s of [-0.82, 0.82]) { E('celik', boru([[x + s, 0, bz - 0.24], [x + s, 0.42, bz - 0.2], [x + s, 0.66, bz - 0.17], [x + s, 0.68, bz + 0.1], [x + s, 0.62, bz + 0.26]], 0.02, 24, 8)); E('celik', boru([[x + s, 0, bz + 0.3], [x + s, 0.42, bz + 0.2], [x + s, 1.0, bz + 0.38]], 0.02, 16, 8)); E('celik', cubuk([x + s, 0.42, bz - 0.2], [x + s, 0.42, bz + 0.22], 0.016)); } carp.push({ x0: x - 0.95, x1: x + 0.95, z0: bz - 0.3, z1: bz + 0.45 }); }
  // trafik lambası
  { const x = 15.6, q = Y.KALDIRIM.z0 + 0.5; E('boyaMetal', silindir(0.05, 0.07, 3.6, 14), [x, 1.8, q], undefined, 1, 0xc9ccca); E('boyaMetal', yuvarlak(0.3, 0.86, 0.22, 0.04), [x + 0.22, 2.95, q], undefined, 1, 0x15181a); for (const [i, c] of [0xff2a1a, 0x4a3a10, 0x0f3a1c].entries()) { E(i ? 'plastik' : 'neonKirmizi', silindir(0.09, 0.09, 0.03, 20), [x + 0.22, 3.22 - i * 0.27, q - 0.115], [1.57, 0, 0], 1, i ? c : 0xffffff); E('boyaMetal', torna([[0.1, 0], [0.105, 0.09], [0.1, 0.09]], 18), [x + 0.22, 3.22 - i * 0.27, q - 0.11], [-1.57, 0, 0], 1, 0x15181a); } carp.push({ x, z: q, r: 0.12 }); }
  // uzak apartmanlar
  const pen = (c, d) => tuval(512, 512, (g) => { g.fillStyle = c; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = d; g.fillRect(x * 128 + 8, y * 128 + 100, 112, 12); g.fillStyle = ['#3a4650', '#56646e', '#2c363e'][(x * 3 + y * 5) % 3]; g.fillRect(x * 128 + 26, y * 128 + 30, 76, 62); g.fillStyle = '#eee'; g.fillRect(x * 128 + 62, y * 128 + 30, 4, 62); } }, { tekrar: true });
  for (const [x, zz, w, d, hh, c1, c2] of [[84, -18, 16, 14, 25, '#ead7ae', '#d9802e'], [92, 8, 15, 15, 21, '#8f4a38', '#b9aea0'], [80, 30, 18, 13, 22, '#e6e0d2', '#b05a3a'], [-78, -62, 18, 14, 22, '#dccba8', '#a86a3a'], [-40, -70, 16, 13, 19, '#e9e4d8', '#7a94a8'], [-8, -72, 20, 14, 24, '#e2cfa8', '#c0703a'], [28, -70, 17, 13, 20, '#d8d4ca', '#8a5a4a'], [62, -66, 16, 14, 23, '#efe2c6', '#cc7a34']]) { const t = pen(c1, c2); t.repeat.set(Math.round(w / 12), Math.round(hh / 12)); const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); m.position.set(x, hh / 2 - 0.5, zz); m.layers.set(1); sahne.add(m); const c = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.74, 3.6, 4), new THREE.MeshStandardMaterial({ color: 0x9a4a32, roughness: 0.95 })); c.rotation.y = Math.PI / 4; c.position.set(x, hh + 1.2, zz); c.scale.z = d / w; c.layers.set(1); sahne.add(c); }
}
const K0 = Y.KALDIRIM.z1;
function cimKur(sahne) {
  const R = rng(77), p = [], c = [], u = [], ix = [], nb = A.cimYaprak;
  for (let i = 0; i < nb; i++) { const a = R() * 6.28, d = R() * 0.17, x = Math.cos(a) * d, z = Math.sin(a) * d, h = R.r(0.05, 0.115), w = R.r(0.005, 0.0085), b = R() * 6.28, bx = Math.cos(b), bz = Math.sin(b), e = R.r(0.02, 0.07), o = p.length / 3;
    for (const [t, s] of [[0, -1], [0, 1], [0.55, -0.8], [0.55, 0.8], [1, 0]]) { p.push(x + bz * w * s + bx * e * t * t, h * t, z - bx * w * s + bz * e * t * t); const k = lerp(0.34, 1.12, t); c.push(k * (0.165 + R() * 0.05), k * 0.27, k * 0.055); u.push(0.5, t); }
    ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix);
  // uzaktaki tutam: aynı yerde ve renkte dört geniş üçgen
  const gu = new THREE.BufferGeometry(); { const P = [], C = [], U = []; for (let i = 0; i < Math.min(4, nb); i++) { const o = i * 5, al = (a, b, k) => [0, 1, 2].map(q => p[(o + a) * 3 + q] + (p[(o + b) * 3 + q] - p[(o + a) * 3 + q]) * k), or = nb / Math.min(4, nb) * 0.62; P.push(...al(0, 1, 0.5 - or), ...al(0, 1, 0.5 + or), ...al(4, 4, 0)); for (const q of [0, 1, 4]) { C.push(...c.slice((o + q) * 3, (o + q) * 3 + 3)); U.push(0.5, q === 4 ? 1 : 0); } } gu.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gu.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); gu.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); gu.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.7 });
  mat.onBeforeCompile = (s) => { s.uniforms.uZ = zamanU; s.vertexShader = 'uniform float uZ;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec3 wp=instanceMatrix[3].xyz; float a=sin(uZ*1.7+wp.x*.6+wp.z*.45)*.5+sin(uZ*3.7+wp.x*2.1)*.25; transformed.x+=a*.045*uv.y*uv.y; transformed.z+=a*.03*uv.y*uv.y; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);'); };
  const yog = A.cim, B = 7, parcalar = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  for (let x0 = CIT.x0; x0 < CIT.x1; x0 += B) for (let z0 = CIT.z0; z0 < CIT.z1; z0 += B) {
    const ms = []; for (let i = 0; i < B * B * yog; i++) { const x = x0 + R() * B, z = z0 + R() * B; if (x > CIT.x1 || z > CIT.z1) continue; const sey = n2(x / 30, z / 30); if (sey < 0.36 && R() < 0.6) continue; if (Y.cimMi(x, z)) ms.push([x, z, R.r(0.7, 1.35) * (0.6 + sey * 0.8), sey]); }
    if (!ms.length) continue; const im = new THREE.InstancedMesh(g, mat, ms.length);
    ms.forEach(([x, z, s, y], i) => { m4.compose(new THREE.Vector3(x, -0.035, z), q.setFromAxisAngle(up, R() * 6.28), new THREE.Vector3(s, s, s)); im.setMatrixAt(i, m4); const w = R(); im.setColorAt(i, col.setRGB(0.8 + w * 0.5, 0.85 + w * 0.25, 0.7 + w * 0.3)); });
    im.receiveShadow = true; im.layers.set(1); im.computeBoundingSphere(); im.matrixAutoUpdate = false; im.renderOrder = 1; im.userData.m = [x0 + B / 2, z0 + B / 2]; parcalar.push(im); sahne.add(im);
  }
  // papatyalar
  const az = A.lod < 0.7, pap = birlestir([boya(silindir(0.022, 0.018, 0.004, az ? 5 : 9), 0xffffff), boya(silindir(0.008, 0.008, 0.009, az ? 4 : 7), 0xf2b807), boya(silindir(0.0025, 0.0025, 0.16, az ? 3 : 4).translate(0, -0.08, 0), 0x4d7a2c)]), ps = [];
  while (ps.length < 700) { const cx = R.r(CIT.x0, CIT.x1), cz = R.r(CIT.z0, CIT.z1); for (let i = 0; i < 8; i++) { const x = cx + R.r(-1, 1), z = cz + R.r(-1, 1); if (Y.cimMi(x, z)) ps.push([x, z]); } }
  const pi = new THREE.InstancedMesh(pap, M.mat, ps.length); ps.forEach(([x, z], i) => { m4.compose(new THREE.Vector3(x, R.r(0.07, 0.11), z), q.setFromEuler(new THREE.Euler(R.r(-0.4, 0.4), 0, R.r(-0.4, 0.4))), new THREE.Vector3(1, 1, 1)); pi.setMatrixAt(i, m4); }); pi.layers.set(1); sahne.add(pi);
  return (k) => { for (const im of parcalar) { const d = Math.hypot(im.userData.m[0] - k.x, im.userData.m[1] - k.z); im.visible = d < A.cimUzak; im.geometry = d < A.cimYakin ? g : gu; } };
}
function lambaKur(sahne, carp) {
  const T = new Takim(), dir = [[-21.9, -16.3], [-3, -16.3], [-21.9, 0.6], [-25.5, -9.5], [-25.6, -24], [-9, -22], [1.5, -22], [-33, -13], [-33, 0]], amp = [];
  for (const [x, z] of dir) { T.ekle(M.kereste, silindir(0.065, 0.085, 4.4, 10), [x, 2.2, z]); T.ekle(M.kereste, silindir(0.02, 0.02, 0.3, 6), [x, 4.25, z], [0, 0, 1.57]); carp.push({ x, z, r: 0.14 }); }
  const hat = [[0, 1], [0, 2], [1, 'g'], [2, 'g'], [0, 3], [3, 7], [7, 8], [0, 4], [1, 5], [5, 6], [4, 5], [0, 's'], [1, 's']], oz = { g: [Y.GISE.x, Y.GISE.z0 - 0.4, 4.0], s: [-14.8, -7.6, 4.3] };
  for (const [a, b] of hat) { const A = [dir[a][0], 4.25, dir[a][1]], q = oz[b], B = q ? [q[0], q[2], q[1]] : [dir[b][0], 4.25, dir[b][1]], L = Math.hypot(A[0] - B[0], A[2] - B[2]), n = Math.round(L / 0.85), pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n, y = lerp(A[1], B[1], t) - Math.sin(t * Math.PI) * L * 0.055; pts.push(new THREE.Vector3(lerp(A[0], B[0], t), y, lerp(A[2], B[2], t))); if (i && i < n) amp.push(pts.at(-1)); }
    T.ekle(M.lastik, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, 0.008, 4), undefined, undefined, undefined, 0x111111); }
  // fotoğraftaki beyaz direkli top fenerler
  const kure = M.kure = new THREE.MeshStandardMaterial({ color: 0xf6f4ee, emissive: 0xffe2b0, emissiveIntensity: 0, roughness: 0.25 }), ky = [[20.4, -12.6], [30.4, -8.0], [9.5, -15.2], [-1.6, -17], [-17, -17.2], [40.2, -7], [34.6, 18.6], [-26.4, 0.4]];
  for (const [x, z] of ky) { T.ekle(M.boyaMetal, silindir(0.04, 0.05, 2.9, 12), [x, 1.45, z], undefined, 1, 0xf2f1ec); T.ekle(M.boyaMetal, silindir(0.09, 0.07, 0.08, 14), [x, 2.92, z], undefined, 1, 0xf2f1ec); T.ekle(M.boyaMetal, silindir(0.1, 0.12, 0.2, 14), [x, 0.1, z], undefined, 1, 0xf2f1ec); const m = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 16), kure); m.position.set(x, 3.12, z); m.castShadow = true; sahne.add(m); carp.push({ x, z, r: 0.1 }); }
  const g = T.kur(); sahne.add(g);
  const renk = [0xffb45a, 0xff5040, 0x50d060, 0x4a90ff, 0xffe060], bg = torna([[0, -0.075], [0.022, -0.068], [0.034, -0.045], [0.03, -0.02], [0.014, 0], [0.014, 0.02], [0, 0.02]], 10), yer = {}; amp.forEach((p, i) => (yer[i % 5] ||= []).push(p));
  const mats = []; for (const k in yer) { const m = new THREE.MeshStandardMaterial({ color: renk[k], emissive: renk[k], emissiveIntensity: 0.4, roughness: 0.3 }), im = new THREE.InstancedMesh(bg, m, yer[k].length), m4 = new THREE.Matrix4(); yer[k].forEach((p, i) => im.setMatrixAt(i, m4.makeTranslation(p.x, p.y - 0.02, p.z))); im.computeBoundingSphere(); sahne.add(im); mats.push(m); }
  return mats;
}
