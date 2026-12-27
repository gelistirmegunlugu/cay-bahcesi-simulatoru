// Çarpışan araba modeli (videodaki tip): iki tonlu gövde, çift ampullü farlar, kalın lastik tampon,
// siyah koltuk + tutunma barı, plaka, krom çıtalar, arkada uzun direk ve tavana değen yarım halka tel.
// Yerel eksen: ön = +z
import * as THREE from 'three';
import { Takim, loft, boru, silindir, yuvarlak, kutu, torna, boya, lerp, smooth, birlestir, pmYaz } from '../core/geo.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pmMalz } from '../core/malzeme.js';
import { tuval } from '../core/dokular.js';

const boruK = boru, silindirK = silindir, tornaK = torna, yuvarlakK = yuvarlak;
const A = 0.5, ON = 0.9, AR = 0.86; // yarı en, ön ve arka uzunluk
function plan(t, k = 0) { // t: 0 = ön orta, 0.25 = sağ yan, 0.5 = arka orta
  const a = t * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), n = 2 / 2.9, b = c > 0 ? ON : AR, da = c > 0 ? 1 - 0.13 * c * c : 1 - 0.04 * c * c;
  const x = Math.sign(s) * Math.abs(s) ** n * A * da, z = Math.sign(c) * Math.abs(c) ** n * b; if (!k) return [x, z];
  const e = 1e-3, p = plan(t - e), q = plan(t + e), tx = q[0] - p[0], tz = q[1] - p[1], L = Math.hypot(tx, tz) || 1; return [x - tz / L * k, z + tx / L * k];
}
const ust = (t) => { // gövde üst çizgisi
  const [, z] = plan(t); if (z > 0.25) return lerp(0.665, 0.5, smooth(0.25, 0.9, z)); if (z > -0.02) return lerp(0.545, 0.665, smooth(-0.02, 0.25, z)); if (z > -0.3) return 0.545 + smooth(-0.02, -0.3, z) * 0.0 + (0.02 + z) * -0.02; return lerp(0.55, 0.77, smooth(-0.3, -0.66, z));
};

// kaba: gölge, yansıma ve uzak görünüş için sade hali
export function carpisanGeo(kaba) {
  const N = kaba ? 32 : 96, halka = (f) => Array.from({ length: N }, (_, i) => f(i / N)), az = (n, m) => kaba ? Math.max(m, Math.round(n * 0.3)) : n;
  const boru = (p, r, s, rs, k) => boruK(p, r, az(s, 4), az(rs, 4), k), silindir = (a, b, h, n) => silindirK(a, b, h, az(n, 6)), torna = (p, n) => tornaK(p, az(n, 8)), yuvarlak = (w, h, d, r, n = 3) => kaba ? kutu(w, h, d) : yuvarlakK(w, h, d, r, n);
  const ters = (g, C) => { const R = g.attributes.position.count / C; if (g.attributes.normal.getY((R >> 1) * C + (C >> 1)) < 0) { const x = g.index.array; for (let q = 0; q < x.length; q += 3) [x[q], x[q + 1]] = [x[q + 1], x[q]]; g.computeVertexNormals(); } return g; };
  const P = { lastik: [], govde: [], serit: [], siyah: [], krom: [], far: [], stop: [], plaka: [], karartma: [] };
  // tampon: alt şişkin, üst dudaklı
  const kes = [[-0.05, 0.075], [0.05, 0.07], [0.098, 0.09], [0.118, 0.13], [0.12, 0.175], [0.104, 0.212], [0.072, 0.232], [0.062, 0.244], [0.072, 0.262], [0.076, 0.285], [0.06, 0.305], [0.02, 0.315], [-0.05, 0.312]];
  P.lastik.push(loft(kes.map(([o, y]) => halka(t => { const [x, z] = plan(t, o); return [x, y, z]; })), { kapali: true }));
  // yan gövde kabuğu
  const kat = kaba ? 5 : 11, disa = (v) => 0.012 * Math.sin(v * 3.0) - smooth(0.78, 1, v) * 0.038;
  const rows = []; for (let i = 0; i <= kat; i++) { const v = i / kat; rows.push(halka(t => { const [x, z] = plan(t, disa(v)); const h = ust(t); return [x, lerp(0.3, h - 0.03, Math.min(1, v / 0.78)) + smooth(0.78, 1, v) * 0.03, z]; })); }
  P.govde.push(loft(rows, { kapali: true }));
  const ic = (t) => { const [x, z] = plan(t, -0.026); return [x, ust(t), z]; };
  // kaput: üç parça (yan-orta-yan), orta koyu ton
  const tB = 0.222, ns = az(40, 10), nj = kaba ? 4 : 10, kaput = (u0, u1, dis = 0) => { const rr = []; for (let i = 0; i <= ns; i++) { const t = lerp(0.002, tB, (i / ns) ** 0.95), a = ic(t), [zf] = [ic(0)[2]], row = []; for (let j = 0; j <= nj; j++) { const dar = lerp(0.78, 1, i / ns), k = 0.42 * dar; let u = lerp(u0, u1, j / nj); u = Math.abs(u) === 2 ? Math.sign(u) : u * k; if (u0 === -2) u = lerp(-1, -k, j / nj); if (u1 === 2) u = lerp(k, 1, j / nj); const cr = 0.062 * smooth(0, 0.22, zf - a[2]) * (1 - u * u) + (Math.abs(u) < k ? 0.012 * smooth(0, 0.3, zf - a[2]) * (1 - (u / k) ** 8) : 0); row.push([a[0] * u, a[1] + cr + dis, a[2] + 0.03 * (1 - u * u) * smooth(tB * 0.55, tB, t) * -1]); } rr.push(row); } return ters(loft(rr, {}), nj + 1); };
  P.govde.push(kaput(-2, -1), kaput(1, 2)); P.serit.push(kaput(-1, 1)); P.cikartma = [kaput(-1, 1, 0.004)];
  // arka güverte
  { const rr = []; for (let i = 0; i <= 12; i++) { const t = lerp(0.498, 0.398, i / 12), a = ic(t), row = []; for (let j = 0; j <= 14; j++) { const u = j / 7 - 1; row.push([a[0] * u, a[1] + 0.03 * smooth(0, 0.12, a[2] - ic(0.5)[2]) * (1 - u * u), a[2]]); } rr.push(row); } P.serit.push(ters(loft(rr, {}), 15)); }
  // kokpit: siyah pervaz + iç tekne
  const t0 = tB, t1 = 0.398, yan = (s) => Array.from({ length: 22 }, (_, i) => { const t = lerp(t0, t1, i / 21), p = ic(t); return [p[0] * s * 0.985, p[1] + 0.004, p[2]]; });
  const s1 = yan(1), s2 = yan(-1), on = s1[0], ark = s1.at(-1);
  P.siyah.push(boru([...s1, ...Array.from({ length: 7 }, (_, i) => { const u = 1 - (i + 1) / 4; return [ark[0] * u, ark[1] + 0.03 * (1 - u * u), ark[2] + 0.0]; }), ...s2.slice().reverse(), ...Array.from({ length: 7 }, (_, i) => { const u = (i + 1) / 4 - 1; return [on[0] * u, on[1] + 0.055 * (1 - u * u), on[2] - 0.03 * (1 - u * u)]; })], 0.024, 160, 8, true));
  { const cev = [...s1, ...s2.slice().reverse()], rr = []; for (const [k, y] of [[1, null], [0.93, 0.5], [0.86, 0.34], [0.8, 0.27], [0.02, 0.27]]) rr.push(cev.map(p => [p[0] * k, y === null ? p[1] : Math.min(p[1], y), (p[2] + 0.22) * k - 0.22])); P.siyah.push(loft(rr, { kapali: true, ters: false }), loft(rr, { kapali: true, ters: true })); }
  // gösterge paneli
  P.siyah.push(loft([0, 1, 2, 3, 4].map(i => { const a = [[0.3, 0.71], [0.22, 0.715], [0.16, 0.69], [0.15, 0.62], [0.17, 0.45]][i]; return Array.from({ length: 13 }, (_, j) => { const u = j / 6 - 1; return [u * 0.42, a[1] - 0.05 * u * u, a[0] - 0.03 * u * u]; }); }), {}), loft([0, 1, 2, 3, 4].map(i => { const a = [[0.3, 0.71], [0.22, 0.715], [0.16, 0.69], [0.15, 0.62], [0.17, 0.45]][i]; return Array.from({ length: 13 }, (_, j) => { const u = j / 6 - 1; return [u * 0.42, a[1] - 0.05 * u * u, a[0] - 0.03 * u * u]; }); }), { ters: true }));
  // koltuk: çift kişilik, dikişli
  for (const s of [-1, 1]) { const m = yuvarlak(0.37, 0.12, 0.4, 0.05, 4).translate(s * 0.19, 0.38, -0.33), b = yuvarlak(0.37, 0.46, 0.11, 0.05, 4).rotateX(-0.2).translate(s * 0.19, 0.61, -0.575), h = yuvarlak(0.24, 0.13, 0.085, 0.035, 4).rotateX(-0.16).translate(s * 0.19, 0.93, -0.665); P.siyah.push(m, b, h); for (let i = 0; i < 4; i++) P.siyah.push(yuvarlak(0.34, 0.008, 0.012, 0.004, 1).rotateX(-0.2).translate(s * 0.19, 0.5 + i * 0.08, -0.497 - i * 0.017)); }
  // tutunma barı (arkada siyah kalın kavis)
  P.siyah.push(boru([[-0.37, 0.72, -0.62], [-0.385, 0.88, -0.69], [-0.34, 1.0, -0.74], [-0.15, 1.035, -0.765], [0.15, 1.035, -0.765], [0.34, 1.0, -0.74], [0.385, 0.88, -0.69], [0.37, 0.72, -0.62]], 0.03, 60, 10), boru([[-0.3, 0.98, -0.75], [-0.25, 0.82, -0.75], [-0.2, 0.75, -0.76]], 0.018, 14, 8), boru([[0.3, 0.98, -0.75], [0.25, 0.82, -0.75], [0.2, 0.75, -0.76]], 0.018, 14, 8));
  P.siyah.push(torna([[0, 0], [0.075, 0], [0.07, 0.05], [0.045, 0.09], [0.032, 0.2], [0, 0.2]], 20).translate(0, 0.76, -0.76));
  // farlar: krom çerçeve, cam, içte ikişer ampul
  const yuz = (t, y, k) => { const [x, z] = plan(t, k), [x2, z2] = plan(t, k + 0.05); return { p: [x, y, z], ry: Math.atan2(x2 - x, z2 - z) }; };
  const kavis = (tA, tC, y0, y1, k, seg = 10) => loft(Array.from({ length: 5 }, (_, i) => { const v = i / 4; return Array.from({ length: seg + 1 }, (_, j) => { const [x, z] = plan(lerp(tA, tC, j / seg), k + 0.006 * Math.sin(v * Math.PI)); return [x, lerp(y0, y1, v), z]; }); }), { ters: false });
  const cift = (list, g) => { list.push(g); const m = g.clone().scale(-1, 1, 1), x = m.index.array; for (let q = 0; q < x.length; q += 3) [x[q], x[q + 1]] = [x[q + 1], x[q]]; list.push(m); };
  const cer = (tA, tC, y0, y1, k, r) => boru([...Array.from({ length: 9 }, (_, i) => { const [x, z] = plan(lerp(tA, tC, i / 8), k); return [x, y1, z]; }), ...Array.from({ length: 9 }, (_, i) => { const [x, z] = plan(lerp(tC, tA, i / 8), k); return [x, y0, z]; })], r, 70, 6, true);
  const fA = 0.018, fC = 0.083; cift(P.far, kavis(fA, fC, 0.365, 0.462, 0.02)); cift(P.krom, cer(fA, fC, 0.362, 0.465, 0.02, 0.0085)); cift(P.karartma, kavis(fA - 0.004, fC + 0.006, 0.352, 0.475, 0.013));
  for (const t of [0.034, 0.063]) { const f = yuz(t, 0.413, 0.027); cift(P.ampul ||= [], new THREE.CircleGeometry(0.03, 20).rotateY(f.ry).translate(...f.p)); cift(P.krom, new THREE.TorusGeometry(0.033, 0.0045, az(6, 3), az(22, 8)).rotateY(f.ry).translate(...f.p)); }
  // ortadaki böbrek ızgara
  for (const s of [-1, 1]) { P.krom.push(yuvarlak(0.03, 0.1, 0.03, 0.012).translate(s * 0.018, 0.415, 0.925)); P.karartma.push(yuvarlak(0.018, 0.084, 0.012, 0.008).translate(s * 0.018, 0.415, 0.938)); }
  // stoplar, plaka, krom çıtalar
  cift(P.stop, kavis(0.425, 0.478, 0.5, 0.592, 0.018)); cift(P.krom, cer(0.425, 0.478, 0.497, 0.595, 0.018, 0.006)); { const f = yuz(0.5, 0.546, 0.022); P.plaka.push(new THREE.PlaneGeometry(0.16, 0.09).rotateY(Math.PI).translate(0, 0.546, -AR - 0.022)); P.karartma.push(yuvarlak(0.176, 0.106, 0.02, 0.008).translate(0, 0.546, -AR - 0.011)); void f; }
  const cita = (a, b, y, k, r) => boru(Array.from({ length: 34 }, (_, i) => { const [x, z] = plan(lerp(a, b, i / 33), k); return [x, y, z]; }), r, 90, 6); for (const y of [0.365, 0.4, 0.435, 0.468]) P.krom.push(cita(0.395, 0.605, y, 0.017, 0.0085));
  for (const [a, b] of [[0.112, 0.375], [0.625, 0.888]]) { P.krom.push(cita(a, b, 0.43, 0.017, 0.008), cita(a, b, 0.345, 0.016, 0.006)); } cift(P.karartma, kavis(0.115, 0.37, 0.355, 0.42, 0.0125, 30));
  // direksiyon
  { const g = birlestir([new THREE.TorusGeometry(0.135, 0.016, az(10, 5), az(36, 14)), ...[0, 2.1, 4.2].map(a => yuvarlak(0.024, 0.13, 0.012, 0.005).translate(0, 0.065, 0).rotateZ(a + Math.PI)), silindir(0.036, 0.036, 0.03, 18).rotateX(1.57)]); P.direksiyon = g; }
  // direk + yarım halka
  const H = 3.05, dk = silindir(0.017, 0.021, H - 0.96 - 0.12, 12).translate(0, 0.96 + (H - 1.08) / 2, -0.76); const tel = boru(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * Math.PI; return [0, H - 0.13 + Math.sin(a) * 0.125, -0.76 + Math.cos(a) * 0.125]; }), 0.0075, 30, 8), pab = birlestir([tel, silindir(0.03, 0.024, 0.07, 12).translate(0, H - 0.15, -0.76), cubukX(H)]);
  const out = {}; for (const k in P) out[k] = Array.isArray(P[k]) ? birlestir(P[k].map(g => boya(g, 0xffffff))) : P[k]; out.direk = dk; out.tel = pab; return out;
}
const cubukX = (H) => silindir(0.007, 0.007, 0.25, 6).rotateX(1.57).translate(0, H - 0.13, -0.76);

export const RENKLER = [['#c9ccd0', '#b5532a'], ['#0d6b5c', '#23252b'], ['#c2a84e', '#6b3a22'], ['#b3202c', '#e8e4d8'], ['#1b4fb0', '#d8dde2'], ['#e4e2da', '#a01c2c'], ['#d9691e', '#2a2320'], ['#5a2d82', '#c9b458'], ['#2f8f3e', '#e9e3c8'], ['#d9a916', '#20324f']];
let G = null, ort = null;
// düz renkli parçalar tek gövdede (renk, pürüz ve metallik köşede), iki tonlu boya ikinci gövdede
const topla = (P, kaba) => { const k = ort, l = [[P.lastik, k.lastik], [P.siyah, k.siyah], [P.krom, k.krom], [P.karartma, k.kar]]; if (kaba) l.push([P.direksiyon.clone().rotateX(0.92).translate(0, 0.735, 0.075), k.siyah]); const hazir = (g, m) => pmYaz(boya(birlestir([g.clone()]), 0xffffff), m);
  return { duz: mergeGeometries(l.map(([g, m]) => hazir(g, m)), false), direksiyon: hazir(P.direksiyon, k.siyah), direk: mergeGeometries([hazir(P.direk, k.direk), hazir(P.tel, k.tel)], false), boyali: [P.govde, P.serit], isik: { far: P.far, ampul: P.ampul, stop: P.stop, plaka: P.plaka, cikartma: P.cikartma } }; };
export function carpisanAraba(i) {
  ort ||= { lastik: new THREE.MeshStandardMaterial({ color: 0x5a5b5f, roughness: 0.7 }), siyah: new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.55 }), kar: new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.35 }), krom: new THREE.MeshStandardMaterial({ color: 0xb9bdc2, metalness: 1, roughness: 0.18 }), direk: new THREE.MeshStandardMaterial({ color: 0x8a3b30, roughness: 0.45, metalness: 0.4 }), tel: new THREE.MeshStandardMaterial({ color: 0xd9a35c, metalness: 1, roughness: 0.3 }),
    duz: pmMalz({ side: THREE.DoubleSide, name: 'arabaDuz' }), boya: new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.42, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.15, side: THREE.DoubleSide }),
    cik: new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2, map: tuval(512, 512, (c) => { c.clearRect(0, 0, 512, 512); c.strokeStyle = '#ffb020'; c.lineCap = c.lineJoin = 'round'; for (const [w, s] of [[30, '#e85a10'], [17, '#ffc83a']]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.moveTo(130, 290); c.bezierCurveTo(200, 180, 260, 330, 330, 210); c.bezierCurveTo(360, 160, 400, 210, 360, 250); c.lineTo(250, 285); c.stroke(); } }) }) };
  G ||= [topla(carpisanGeo()), topla(carpisanGeo(true), true)];
  const [c1, c2] = RENKLER[i % RENKLER.length], g = new THREE.Group(), direk = new THREE.Group(), add = (geo, mat, ust = g, katman = 1) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.layers.set(katman); m.matrixAutoUpdate = false; if (ust === direk) m.position.set(0, -0.95, 0.76); m.updateMatrix(); ust.add(m); return m; };
  const boyali = (k) => mergeGeometries(G[k].boyali.map((b, j) => boya(b.clone(), j ? c2 : c1)), false), yakin = [], uzak = [], is = G[0].isik;
  yakin.push(add(G[0].duz, ort.duz), add(boyali(0), ort.boya), add(is.cikartma, ort.cik)); const kb = boyali(1); uzak.push(add(G[1].duz, ort.duz), add(kb, ort.boya));
  // gölge ve yansıma sade gövdeden
  for (const [q, m] of [[G[1].duz, ort.duz], [kb, ort.boya]]) { const s = add(q, m, g, 2); s.layers.enable(3); s.castShadow = true; }
  const far = add(is.far, new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.08, emissive: 0xffb060, emissiveIntensity: 0.1, side: THREE.DoubleSide, clearcoat: 1 })), ampul = add(is.ampul, new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffc070, emissiveIntensity: 0.3, side: THREE.DoubleSide }), g, 0), stop = add(is.stop, new THREE.MeshStandardMaterial({ color: 0xa00a12, emissive: 0xff1420, emissiveIntensity: 0.3, roughness: 0.15, side: THREE.DoubleSide }), g, 0);
  yakin.push(far, add(is.plaka, new THREE.MeshStandardMaterial({ roughness: 0.5, map: tuval(160, 90, (c) => { c.fillStyle = '#141414'; c.fillRect(0, 0, 160, 90); c.fillStyle = '#ffd23a'; c.textAlign = 'center'; c.font = '700 74px Rubik'; c.fillText(String(i + 1).padStart(2, '0'), 80, 71); }) })));
  const kol = new THREE.Group(), dir = new THREE.Group(); kol.position.set(-0.0, 0.735, 0.075); kol.rotation.x = 0.92; kol.add(dir); g.add(kol); yakin.push(add(G[0].direksiyon, ort.duz, dir));
  yakin.push(add(G[0].direk, ort.duz, direk)); uzak.push(add(G[1].direk, ort.duz, direk)); { const s = add(G[1].direk, ort.duz, direk, 2); s.layers.enable(3); s.castShadow = true; } g.add(direk);
  let yk = null; g.userData = { direksiyon: dir, direk, isik(k) { far.material.emissiveIntensity = 0.05 + k * 0.45; ampul.material.emissiveIntensity = 0.2 + k * 3.2; }, fren(k) { stop.material.emissiveIntensity = 0.25 + k * 1.3; }, ayrinti(v) { if (v === yk) return; yk = v; for (const m of yakin) m.visible = v; for (const m of uzak) m.visible = !v; } };
  g.userData.ayrinti(true); return g;
}
