// Çocuk araçları: benzinli mini ATV ve akülü araba. Yerel eksen: ön = +z, sol = +x
import * as THREE from 'three';
import { Takim, loft, kutu, silindir, cubuk, yuvarlak, torna, boru, lerp, smooth } from '../core/geo.js';
import { M } from '../core/malzeme.js';
import { tuval } from '../core/dokular.js';

const kapla = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.32, clearcoat: 0.85, clearcoatRoughness: 0.14, side: THREE.DoubleSide, vertexColors: true });
let ortak = null;
const malz = () => ortak ||= {
  siyah: new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.62, side: THREE.DoubleSide, vertexColors: true }),
  bayrak: new THREE.MeshStandardMaterial({ color: 0xff6a14, emissive: 0xff5a10, emissiveIntensity: 0.12, roughness: 0.8, side: THREE.DoubleSide, vertexColors: true }),
};
const farMalz = () => new THREE.MeshStandardMaterial({ color: 0xf6f3e6, emissive: 0xffe2ae, emissiveIntensity: 0.1, roughness: 0.15, vertexColors: true });
const stopMalz = () => new THREE.MeshStandardMaterial({ color: 0xa50f16, emissive: 0xff1818, emissiveIntensity: 0.15, roughness: 0.25, vertexColors: true });
// yuvarlatılmış kesit: z, merkez y, yarı en, yarı boy
const kesit = ([z, y, w, h], us = 2.8, n = 28) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 2 / us; return [Math.sign(c) * Math.abs(c) ** k * w, y + Math.sign(s) * Math.abs(s) ** k * h, z]; });
const govdeLoft = (l, us) => loft(l.map(q => kesit(q, us)), { kapali: true, bas: true, son: true });

// lastik + jant; tırtıklı ise arazi dişli
function teker(r, w, { dis = 0, jant = 0xc9ccd0, kapak = 0xc9ccd0 } = {}) {
  const T = new Takim(), h = w / 2, don = (g) => g.rotateZ(Math.PI / 2);
  T.ekle(M.lastik, don(torna([[r * 0.52, -h * 0.86], [r * 0.7, -h], [r * 0.88, -h * 0.94], [r * 0.97, -h * 0.68], [r, 0], [r * 0.97, h * 0.68], [r * 0.88, h * 0.94], [r * 0.7, h], [r * 0.52, h * 0.86]], 32)), undefined, undefined, undefined, 0x1b1b1c);
  for (let i = 0; i < dis; i++) for (const s of [-1, 0, 1]) { const a = (i + (s ? 0 : 0.5)) / dis * Math.PI * 2; T.ekle(M.lastik, kutu(w * 0.27, r * 0.09, r * 0.19).translate(s * w * 0.33, r * (s ? 0.985 : 1.01), 0).rotateX(a), undefined, undefined, undefined, 0x222223); }
  T.ekle(M.boyaMetal, don(torna([[0, -h * 0.5], [r * 0.5, -h * 0.5], [r * 0.56, -h * 0.84], [r * 0.58, 0], [r * 0.56, h * 0.84], [r * 0.5, h * 0.72], [r * 0.42, h * 0.3], [r * 0.2, h * 0.42], [0, h * 0.44]], 28)), undefined, undefined, undefined, jant);
  T.ekle(M.boyaMetal, don(silindir(r * 0.17, r * 0.19, h * 0.4, 18)), [h * 0.55, 0, 0], undefined, 1, kapak); T.ekle(M.boyaMetal, don(silindir(r * 0.17, r * 0.19, h * 0.4, 18)), [-h * 0.45, 0, 0], undefined, 1, kapak);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; T.ekle(M.mat, don(silindir(r * 0.07, r * 0.07, h * 0.2, 10)), [h * 0.42, Math.cos(a) * r * 0.31, Math.sin(a) * r * 0.31], undefined, 1, 0x141414); }
  return T;
}
// dört teker: ön ikisi hem döner hem yönlenir
function tekerTak(G, T, r, iz, on, ar) {
  const teker = [], yon = [];
  for (const [s, z] of [[1, on], [-1, on], [1, ar], [-1, ar]]) { const y = new THREE.Group(), d = new THREE.Group(), i = T.kur(); if (s < 0) i.rotation.y = Math.PI; d.add(i); y.add(d); y.position.set(s * iz, r, z); G.add(y); teker.push(d); if (z === on) yon.push(y); }
  return { teker, yon };
}
function bayrakTak(T, x, y, z) { // çocuk uzaktan görünsün diye esnek direkli flama
  const ust = y + 1.02; T.ekle(M.plastik, boru([[x, y, z], [x, y + 0.5, z - 0.015], [x, ust, z - 0.07]], 0.0045, 12, 6), undefined, undefined, undefined, 0xf4f0e4);
  T.ekle(malz().bayrak, loft([0, 1, 2, 3, 4, 5].map(i => { const u = i / 5, d = Math.sin(u * 4.4) * 0.016 * u; return [[x + d, ust - 0.002 - u * 0.075, z - 0.07 - u * 0.24], [x + d, ust - 0.152 + u * 0.072, z - 0.062 - u * 0.24]]; }), {}));
}
const plaka = (yazi, w, h, zemin = '#f6f6f2', renk = '#111') => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ roughness: 0.5, map: tuval(Math.round(w * 1200), Math.round(h * 1200), (c, W, H) => { c.fillStyle = zemin; c.fillRect(0, 0, W, H); c.strokeStyle = renk; c.lineWidth = H * 0.06; c.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12); c.fillStyle = renk; c.font = `700 ${H * 0.68}px Rubik`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(yazi, W / 2, H * 0.54); }) }));

export function miniAtv(renk = 0xc91a16) {
  const T = new Takim(), G = new THREE.Group(), P = kapla(renk), { siyah } = malz(), e = (m, ...a) => T.ekle(M[m], ...a), F = farMalz(), S = stopMalz();
  const r = 0.185, on = 0.4, ar = -0.38, iz = 0.29;
  // şasi, motor, akslar
  for (const s of [-1, 1]) { e('boyaMetal', boru([[s * 0.09, 0.2, -0.42], [s * 0.11, 0.16, -0.15], [s * 0.11, 0.16, 0.2], [s * 0.09, 0.24, 0.44], [s * 0.07, 0.4, 0.4]], 0.014, 30, 8), undefined, undefined, undefined, 0x1a1b1d); e('boyaMetal', boru([[s * 0.09, 0.2, -0.42], [s * 0.1, 0.36, -0.46], [s * 0.1, 0.41, -0.2], [s * 0.07, 0.44, 0.12]], 0.012, 24, 8), undefined, undefined, undefined, 0x1a1b1d); }
  e('dokum', yuvarlak(0.17, 0.15, 0.24, 0.03, 2), [0, 0.24, 0.0]); for (let i = 0; i < 6; i++) e('celik', yuvarlak(0.16, 0.007, 0.13, 0.002, 1), [0, 0.325 + i * 0.013, 0.06]); e('celik', silindir(0.065, 0.065, 0.03, 22), [-0.1, 0.24, -0.02], [0, 0, 1.57]);
  e('celik', cubuk([-iz, r, ar], [iz, r, ar], 0.014)); e('celik', silindir(0.075, 0.075, 0.006, 26), [0.12, r, ar], [0, 0, 1.57]);
  for (const s of [-1, 1]) { // ön salıncak, yaylı amortisörler
    for (const y of [0.16, 0.225]) { e('boyaMetal', cubuk([s * 0.09, y, on - 0.09], [s * 0.23, r + (y - 0.19) * 0.6, on], 0.009, 6), undefined, undefined, undefined, 0x8a1512); e('boyaMetal', cubuk([s * 0.09, y, on + 0.05], [s * 0.23, r + (y - 0.19) * 0.6, on], 0.009, 6), undefined, undefined, undefined, 0x8a1512); }
    for (const [a, b] of [[[s * 0.09, 0.43, on - 0.03], [s * 0.19, 0.2, on - 0.02]], [[s * 0.08, 0.42, ar + 0.05], [s * 0.13, 0.2, ar + 0.01]]]) { e('krom', cubuk(a, b, 0.009)); const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize(), u = new THREE.Vector3(0, 0, 1).cross(d).normalize(), v = d.clone().cross(u), h = []; for (let i = 0; i <= 56; i++) { const q = i / 56, k = q * 7 * Math.PI * 2; h.push(A.clone().lerp(B, 0.1 + q * 0.75).addScaledVector(u, Math.cos(k) * 0.02).addScaledVector(v, Math.sin(k) * 0.02)); } e('boyaMetal', boru(h, 0.0038, 84, 4), undefined, undefined, undefined, 0xe8b21c); }
  }
  e('krom', boru([[-0.08, 0.27, 0.12], [-0.15, 0.24, 0.06], [-0.15, 0.27, -0.2], [-0.13, 0.33, -0.34]], 0.013, 24, 8)); e('celik', silindir(0.034, 0.03, 0.2, 18), [-0.13, 0.35, -0.44], [1.4, 0, 0]);
  // burun, depo ve arka kuyruk tek kabuk
  T.ekle(P, govdeLoft([[0.565, 0.44, 0.05, 0.022], [0.545, 0.445, 0.11, 0.045], [0.48, 0.465, 0.15, 0.072], [0.38, 0.49, 0.155, 0.09], [0.26, 0.515, 0.13, 0.1], [0.14, 0.505, 0.105, 0.095], [0.04, 0.47, 0.095, 0.06], [-0.08, 0.44, 0.095, 0.035]], 2.6));
  T.ekle(P, govdeLoft([[-0.22, 0.43, 0.1, 0.03], [-0.36, 0.455, 0.13, 0.045], [-0.5, 0.485, 0.11, 0.04], [-0.57, 0.5, 0.07, 0.02]], 2.8));
  T.ekle(siyah, govdeLoft([[0.12, 0.555, 0.035, 0.02], [0.07, 0.52, 0.075, 0.035], [-0.02, 0.478, 0.105, 0.04], [-0.14, 0.462, 0.125, 0.045], [-0.28, 0.468, 0.135, 0.045], [-0.4, 0.5, 0.125, 0.04], [-0.47, 0.515, 0.085, 0.022]], 3));
  // çamurluklar
  for (const s of [-1, 1]) for (const [z, a0, a1, R] of [[on, 0.02, 2.72, 0.268], [ar, 0.5, 3.0, 0.262]]) {
    const sat = []; for (let i = 0; i <= 18; i++) { const a = lerp(a0, a1, i / 18), uc = Math.max(0, 1 - Math.min(i, 18 - i) / 3) * 0.035; sat.push(Array.from({ length: 9 }, (_, j) => { const u = j / 8, q = R - 0.05 * smooth(0.72, 1, u) + 0.012 * Math.sin(u * 3); return [s * (lerp(0.115, 0.392 - uc, u)), r + Math.sin(a) * q * 1.02, z + Math.cos(a) * q]; })); }
    T.ekle(P, loft(sat, {})); T.ekle(siyah, boru(sat.map(q => q.at(-1)), 0.0075, 40, 6));
  }
  // basamaklar ve yan korkuluk
  for (const s of [-1, 1]) { T.ekle(siyah, yuvarlak(0.17, 0.016, 0.3, 0.006, 1), [s * 0.235, 0.186, 0.0]); for (let i = 0; i < 6; i++) T.ekle(siyah, yuvarlak(0.15, 0.007, 0.012, 0.002, 1), [s * 0.235, 0.197, -0.12 + i * 0.048]); e('boyaMetal', boru([[s * 0.1, 0.17, 0.16], [s * 0.325, 0.175, 0.15], [s * 0.335, 0.175, -0.14], [s * 0.1, 0.17, -0.17]], 0.011, 30, 8), undefined, undefined, undefined, 0x2a2b2e); }
  // tampon, arka tutamak, farlar, stop
  e('boyaMetal', boru([[-0.1, 0.2, 0.42], [-0.15, 0.24, 0.6], [-0.13, 0.36, 0.66], [0, 0.375, 0.67], [0.13, 0.36, 0.66], [0.15, 0.24, 0.6], [0.1, 0.2, 0.42]], 0.0135, 50, 8), undefined, undefined, undefined, 0x222326); e('boyaMetal', cubuk([-0.15, 0.27, 0.62], [0.15, 0.27, 0.62], 0.01), undefined, undefined, undefined, 0x222326);
  e('boyaMetal', boru([[-0.1, 0.5, -0.44], [-0.13, 0.545, -0.56], [-0.08, 0.56, -0.63], [0.08, 0.56, -0.63], [0.13, 0.545, -0.56], [0.1, 0.5, -0.44]], 0.011, 40, 8), undefined, undefined, undefined, 0x222326);
  for (const s of [-1, 1]) { T.ekle(siyah, yuvarlak(0.098, 0.062, 0.05, 0.018, 3), [s * 0.072, 0.47, 0.525], [-0.2, s * 0.22, 0]); T.ekle(F, yuvarlak(0.08, 0.045, 0.03, 0.014, 3), [s * 0.074, 0.471, 0.541], [-0.2, s * 0.22, 0]); }
  T.ekle(S, yuvarlak(0.1, 0.03, 0.02, 0.008, 2), [0, 0.497, -0.578]); bayrakTak(T, 0.11, 0.5, -0.5); G.add(T.kur());
  const no = plaka('60', 0.12, 0.085, '#ffd23a'); no.position.set(0, 0.325, 0.678); no.rotation.x = -0.1; G.add(no);
  // gidon
  const mil = new THREE.Group(), gidon = new THREE.Group(), D = new Takim(), d = (m, ...a) => D.ekle(M[m], ...a); mil.position.set(0, 0.6, 0.24); mil.rotation.x = -0.35; mil.add(gidon); G.add(mil);
  d('celik', silindir(0.014, 0.017, 0.2, 12), [0, 0.03, 0]); d('krom', boru([[-0.26, 0.15, -0.065], [-0.17, 0.16, -0.03], [-0.07, 0.118, 0], [0.07, 0.118, 0], [0.17, 0.16, -0.03], [0.26, 0.15, -0.065]], 0.0105, 50, 8)); D.ekle(P, yuvarlak(0.13, 0.05, 0.05, 0.018, 3), [0, 0.128, 0.002]);
  for (const s of [-1, 1]) { d('lastik', cubuk([s * 0.175, 0.16, -0.032], [s * 0.268, 0.149, -0.068], 0.0165, 14), undefined, undefined, undefined, 0x161617); d('krom', cubuk([s * 0.165, 0.16, -0.002], [s * 0.25, 0.145, -0.02], 0.0045, 6)); } D.ekle(siyah, yuvarlak(0.06, 0.03, 0.04, 0.008, 2), [0, 0.165, -0.01]); gidon.add(D.kur());
  const tk = tekerTak(G, teker(r, 0.16, { dis: 15, kapak: 0x1c1d1f }), r, iz, on, ar);
  G.userData = { ...tk, r, don(k) { gidon.rotation.y = k * 0.5; for (const y of tk.yon) y.rotation.y = k * 0.5; }, far(k) { F.emissiveIntensity = 0.1 + k * 4; }, fren(k) { S.emissiveIntensity = 0.15 + k * 1.8; },
    otur: { y: 0.5, z: -0.15 }, poz: { elX: 0.22, elY: 0.235, elZ: 0.285, ayX: 0.24, ayY: -0.24, ayZ: 0.13, ac: 0.42 }, buyuk: { elX: 0.22, elY: 0.235, elZ: 0.285, ayX: 0.24, ayY: -0.21, ayZ: 0.17, ac: 0.55 } };
  return G;
}

export function akuluAraba(renk = 0xf2b010) {
  const T = new Takim(), G = new THREE.Group(), P = kapla(renk), { siyah } = malz(), e = (m, ...a) => T.ekle(M[m], ...a), F = farMalz(), S = stopMalz();
  const r = 0.145, on = 0.39, ar = -0.37, iz = 0.285, R = 0.178, yari = 0.34;
  const cek = (s, d, x0, bv) => { const g = new THREE.ExtrudeGeometry(s, { depth: d - bv * 2, bevelEnabled: true, bevelSize: bv, bevelOffset: -bv, bevelThickness: bv, bevelSegments: 4, curveSegments: 20 }); g.translate(0, 0, bv); g.rotateY(-Math.PI / 2); return g.translate(x0 + d, 0, 0); };
  // ana gövde: çamurluk ağızları ve açık kokpit
  const s = new THREE.Shape(); s.moveTo(-0.61, 0.15); s.lineTo(ar - R, 0.12); s.absarc(ar, r - 0.01, R, Math.PI, 0, true); s.lineTo(on - R, 0.12); s.absarc(on, r - 0.01, R, Math.PI, 0, true); s.lineTo(0.62, 0.15); s.lineTo(0.645, 0.24); s.lineTo(0.645, 0.36); s.quadraticCurveTo(0.64, 0.435, 0.55, 0.45); s.lineTo(0.18, 0.515); s.quadraticCurveTo(0.145, 0.51, 0.145, 0.47); s.lineTo(0.145, 0.27); s.lineTo(-0.33, 0.27); s.lineTo(-0.33, 0.47); s.quadraticCurveTo(-0.34, 0.52, -0.4, 0.52); s.lineTo(-0.5, 0.51); s.quadraticCurveTo(-0.63, 0.495, -0.64, 0.38); s.closePath();
  T.ekle(P, cek(s, yari * 2, -yari, 0.026));
  // kapılar
  const k = new THREE.Shape(); k.moveTo(-0.36, 0.23); k.lineTo(0.18, 0.23); k.lineTo(0.18, 0.505); k.quadraticCurveTo(0.1, 0.5, 0.06, 0.46); k.quadraticCurveTo(-0.08, 0.415, -0.22, 0.45); k.quadraticCurveTo(-0.28, 0.5, -0.36, 0.51); k.closePath();
  for (const q of [-1, 1]) { T.ekle(P, cek(k, 0.04, q > 0 ? yari - 0.04 : -yari, 0.008)); e('mat', kutu(0.004, 0.2, 0.006), [q * (yari + 0.0005), 0.34, 0.1], undefined, 1, 0x3a2a08); e('mat', kutu(0.004, 0.2, 0.006), [q * (yari + 0.0005), 0.35, -0.24], undefined, 1, 0x3a2a08); e('krom', yuvarlak(0.016, 0.016, 0.07, 0.006), [q * (yari + 0.008), 0.4, -0.19]); e('krom', yuvarlak(0.012, 0.014, 0.34, 0.005), [q * (yari + 0.004), 0.255, 0.01]);
    for (const [z, a0, a1] of [[on, 0.05, 3.09], [ar, 0.05, 3.09]]) T.ekle(siyah, boru(Array.from({ length: 16 }, (_, i) => { const a = lerp(a0, a1, i / 15); return [q * (yari + 0.002), r - 0.01 + Math.sin(a) * (R + 0.004), z + Math.cos(a) * (R + 0.004)]; }), 0.011, 36, 7)); }
  // teker boşluğu, koltuk, gösterge paneli
  for (const z of [on, ar]) e('mat', kutu(0.36, 0.2, 0.3), [0, 0.2, z], undefined, 1, 0x101011);
  T.ekle(siyah, yuvarlak(0.52, 0.055, 0.34, 0.024, 3), [0, 0.298, -0.14]); T.ekle(siyah, yuvarlak(0.52, 0.36, 0.07, 0.03, 3), [0, 0.47, -0.31], [-0.14, 0, 0]); for (let i = 0; i < 4; i++) T.ekle(siyah, yuvarlak(0.46, 0.007, 0.01, 0.003, 1), [0, 0.4 + i * 0.058, -0.266 - i * 0.008]);
  T.ekle(siyah, yuvarlak(0.58, 0.1, 0.05, 0.02, 3), [0, 0.475, 0.132]); for (const x of [-0.13, 0.13]) { e('krom', new THREE.TorusGeometry(0.026, 0.004, 6, 22), [x, 0.48, 0.105]); e('porselen', silindir(0.024, 0.024, 0.004, 18), [x, 0.48, 0.106], [1.57, 0, 0], 1, 0xf4f2ea); } e('plastik', silindir(0.012, 0.012, 0.012, 12), [0.21, 0.48, 0.103], [1.57, 0, 0], 1, 0xd01818);
  // ön cam ve takla barı
  const cer = [[-0.28, 0.5, 0.2], [-0.265, 0.635, 0.135], [-0.22, 0.672, 0.117], [0, 0.682, 0.112], [0.22, 0.672, 0.117], [0.265, 0.635, 0.135], [0.28, 0.5, 0.2]]; e('krom', boru(cer, 0.0095, 60, 8)); e('arabaCam', loft([0, 1, 2, 3, 4].map(i => { const v = i / 4, w = lerp(0.275, 0.235, v ** 2.4); return [-1, -0.5, 0, 0.5, 1].map(u => [u * w, lerp(0.505, 0.675, v), lerp(0.198, 0.116, v)]); }), { ters: true }));
  e('krom', boru([[-0.27, 0.5, -0.4], [-0.265, 0.7, -0.41], [-0.21, 0.765, -0.415], [0.21, 0.765, -0.415], [0.265, 0.7, -0.41], [0.27, 0.5, -0.4]], 0.0155, 60, 10));
  // yüz: farlar, ızgara, tamponlar, kaput şeridi
  for (const q of [-1, 1]) { e('krom', torna([[0, 0], [0.06, 0], [0.066, 0.02], [0.064, 0.034], [0.055, 0.03], [0.05, 0.014], [0, 0.012]], 28), [q * 0.225, 0.355, 0.638], [1.5708, 0, 0]); T.ekle(F, new THREE.SphereGeometry(0.052, 22, 10, 0, 6.2832, 0, 1.2).scale(1, 0.5, 1), [q * 0.225, 0.355, 0.638], [1.5708, 0, 0]); e('plastik', yuvarlak(0.05, 0.026, 0.02, 0.008), [q * 0.235, 0.265, 0.647], undefined, 1, 0xf08a1a); T.ekle(S, yuvarlak(0.1, 0.055, 0.022, 0.012), [q * 0.235, 0.38, -0.638]); }
  T.ekle(siyah, yuvarlak(0.24, 0.1, 0.02, 0.02, 3), [0, 0.35, 0.642]); for (let i = 0; i < 6; i++) e('krom', yuvarlak(0.009, 0.082, 0.014, 0.003, 1), [-0.09 + i * 0.036, 0.35, 0.65]);
  for (const [z, d] of [[0.665, 1], [-0.66, -1]]) { T.ekle(siyah, boru([[-0.33, 0.2, z - d * 0.09], [-0.29, 0.2, z - d * 0.012], [0, 0.2, z + d * 0.008], [0.29, 0.2, z - d * 0.012], [0.33, 0.2, z - d * 0.09]], 0.03, 40, 12)); }
  const egim = Math.atan2(0.065, 0.37); for (const x of [-0.062, 0.062]) e('plastik', yuvarlak(0.075, 0.004, 0.36, 0.0015, 1), [x, 0.4835, 0.365], [egim, 0, 0], 1, 0xf7f4ea);
  bayrakTak(T, 0.27, 0.51, -0.52); G.add(T.kur()); for (const [z, ry] of [[-0.6435, Math.PI], [0.7065, 0]]) { const p = plaka('60 AKÜ 05', 0.24, 0.058); p.position.set(0, ry ? 0.3 : 0.2, z); p.rotation.y = ry; G.add(p); }
  // direksiyon
  const mil = new THREE.Group(), dir = new THREE.Group(), D = new Takim(); mil.position.set(0, 0.565, 0.075); mil.rotation.x = 0.8; mil.add(dir); G.add(mil);
  D.ekle(siyah, new THREE.TorusGeometry(0.098, 0.0125, 10, 34)); for (let i = 0; i < 3; i++) D.ekle(siyah, yuvarlak(0.018, 0.1, 0.01, 0.004, 1).translate(0, 0.05, 0).rotateZ(i * 2.094 + Math.PI)); D.ekle(P, silindir(0.03, 0.03, 0.022, 18), [0, 0, -0.004], [1.57, 0, 0]); dir.add(D.kur());
  { const m = new Takim(); m.ekle(M.celik, cubuk([0, 0.565, 0.078], [0, 0.49, 0.14], 0.012)); G.add(m.kur()); }
  const tk = tekerTak(G, teker(r, 0.115, { dis: 0, jant: 0xf4f2ea, kapak: 0xc91a16 }), r, iz, on, ar);
  G.userData = { ...tk, r, don(q) { dir.rotation.z = -q * 1.5; for (const y of tk.yon) y.rotation.y = q * 0.48; }, far(q) { F.emissiveIntensity = 0.1 + q * 4; }, fren(q) { S.emissiveIntensity = 0.15 + q * 1.8; },
    otur: { y: 0.33, z: -0.17 }, poz: { teker: 0.095, elY: 0.235, elZ: 0.23, ayX: 0.1, ayY: 0.03, ayZ: 0.36, ac: 0.12 }, buyuk: { teker: 0.095, elY: 0.235, elZ: 0.23, ayX: 0.2, ayY: 0.03, ayZ: 0.42, ac: 0.42 } };
  return G;
}
