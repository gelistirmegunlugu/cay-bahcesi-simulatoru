import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Tekrarlanabilir rastgelelik
export function rng(seed = 1) {
  let a = seed >>> 0;
  const f = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f();
  f.i = (a, b) => Math.floor(f.r(a, b + 1));
  f.s = (arr) => arr[Math.floor(f() * arr.length)];
  return f;
}
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const _c = new THREE.Color();
export function boya(geo, color) {
  const n = geo.attributes.position.count, arr = new Float32Array(n * 3);
  _c.set(color);
  for (let i = 0; i < n; i++) { arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}
// UV'leri metre cinsinden kutu
export function kutu(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dim = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dim[f][0], uv.getY(k) * dim[f][1]); }
  return g;
}
// uzun ekseni boyunca damar gitmesi için uv'yi döndürülmüş kutu
export function kalas(w, h, d) {
  const g = kutu(w, h, d);
  const uv = g.attributes.uv, off = Math.abs(Math.sin(w * 91.7 + h * 37.1 + d * 53.3) * 7);
  const dim = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i, u = uv.getX(k), v = uv.getY(k);
    if (dim[f][0] >= dim[f][1]) uv.setXY(k, u + off, v + off); else uv.setXY(k, v + off, u + off);
  }
  return g;
}
export function silindir(r1, r2, h, seg = 24, open = false) {
  const g = new THREE.CylinderGeometry(r1, r2, h, seg, 1, open), uv = g.attributes.uv, L = Math.PI * 2 * Math.max(r1, r2);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L, uv.getY(i) * h);
  return g;
}
export const yuvarlak = (w, h, d, r = 0.02, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const torna = (pts, seg = 32) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
export const boru = (pts, r, seg = 24, rs = 8, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new THREE.Vector3(...p)), closed, 'centripetal'), seg, r, rs, closed);
export function cubuk(a, b, r, seg = 8) { // iki nokta arası çubuk
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const g = silindir(r, r, L, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  return g;
}
// Kesitlerden yüzey ören loft. rows[i][j] = [x,y,z]; kapali: j yönünde halka
export function loft(rows, { kapali = false, ters = false, bas = false, son = false } = {}) {
  const R = rows.length, C = rows[0].length, pos = [], uv = [], idx = [];
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { pos.push(...rows[i][j]); uv.push(j / (kapali ? C : C - 1), i / (R - 1)); }
  const q = (a, b, c, d) => ters ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c);
  const cols = kapali ? C : C - 1;
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < cols; j++) q(i * C + j, i * C + (j + 1) % C, (i + 1) * C + j, (i + 1) * C + (j + 1) % C);
  const kap = (row, flip) => {
    const o = pos.length / 3; let cx = 0, cy = 0, cz = 0;
    for (const p of row) { pos.push(...p); uv.push(0, 0); cx += p[0]; cy += p[1]; cz += p[2]; }
    pos.push(cx / C, cy / C, cz / C); uv.push(0, 0);
    for (let j = 0; j < C; j++) { const a = o + j, b = o + (j + 1) % C; (flip !== ters) ? idx.push(a, b, o + C) : idx.push(b, a, o + C); }
  };
  if (bas) kap(rows[0], true); if (son) kap(rows[R - 1], false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function normalize(g, renkli) {
  if (!g.index) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); }
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  if (!g.attributes.color) boya(g, renkli ?? 0xffffff);
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  g.morphAttributes = {}; g.clearGroups();
  return g;
}
export const birlestir = (list) => mergeGeometries(list.map(g => normalize(g)), false);

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export function yerlestir(g, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s));
  return g.applyMatrix4(_m);
}
// geometriye malzemenin değerlerini işler
export function pmYaz(g, m) {
  const n = g.attributes.position.count, a = new Uint8Array(n * 4), p = Math.round(m.roughness * 255), q = Math.round(m.metalness * 255); for (let i = 0; i < n; i++) { a[i * 4] = p; a[i * 4 + 1] = q; }
  g.setAttribute('pm', new THREE.BufferAttribute(a, 4, true)); const c = g.attributes.color, { r, g: y, b } = m.color; if (r !== 1 || y !== 1 || b !== 1) for (let i = 0; i < n; i++) c.setXYZ(i, c.getX(i) * r, c.getY(i) * y, c.getZ(i) * b); return g;
}
// Malzemeye göre geometri toplayıp az sayıda çizim çağrısına indiren takım çantası
export class Takim {
  constructor() { this.m = new Map(); this.yigin = [new THREE.Matrix4()]; }
  it(p, r = [0, 0, 0], s = 1) { const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(s, s, s)); this.yigin.push(this.yigin.at(-1).clone().multiply(m)); return this; }
  cek() { this.yigin.pop(); return this; }
  ekle(mat, geo, p, r, s, renk) {
    if (p || r || s) yerlestir(geo, p, r, s ?? 1);
    if (renk !== undefined) boya(geo, renk);
    normalize(geo); geo.applyMatrix4(this.yigin.at(-1));
    if (!this.m.has(mat)) this.m.set(mat, []);
    this.m.get(mat).push(geo); return this;
  }
  // bol: geniş alana yayılmış ağır parçaları bu boyda (m) karelere ayırır; ekranda ve gölgede görünmeyen kareler çizilmez
  kur({ golge = true, alir = true, katman, bol } = {}) {
    const grp = new THREE.Group(), son = new Map(), duz = [...this.m].filter(([m]) => m.userData.toplu);
    for (const [mat, list] of this.m) {
      const t = duz.length > 1 && mat.userData.toplu; if (!t) { son.set(mat, list); continue; }
      const g = pmYaz(mergeGeometries(list, false), mat); if (son.has(t)) son.get(t).push(g); else son.set(t, [g]); // düz malzemeler tek çizimde
    }
    const hepsi = []; for (const [mat, list] of son) { if (!bol || list.length < 300) { hepsi.push([mat, list]); continue; } const kare = new Map(); for (const g of list) { g.computeBoundingSphere(); const c = g.boundingSphere.center, k = Math.floor(c.x / bol) + '_' + Math.floor(c.z / bol); g.boundingSphere = null; if (!kare.has(k)) kare.set(k, []); kare.get(k).push(g); } for (const l of kare.values()) hepsi.push([mat, l]); }
    for (const [mat, list] of hepsi) {
      const mesh = new THREE.Mesh(list.length > 1 ? mergeGeometries(list, false) : list[0], mat);
      mesh.castShadow = golge && !mat.userData.golgesiz; mesh.receiveShadow = alir; mesh.name = mat.name; mesh.matrixAutoUpdate = false; // parçalar takımın içinde kımıldamaz
      if (katman !== undefined) mesh.layers.set(katman);
      grp.add(mesh);
    }
    return grp;
  }
}
