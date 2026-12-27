// Kodla modellenmiş, kemikli insanlar (tek çizim çağrısı). Ön = +z
import * as THREE from 'three';
import { lerp, clamp } from '../core/geo.js';
import { A } from '../core/ayar.js';
import { K, ID, KA, BA, insanGeo, geoYap } from './insanGeo.js';

const TEN = [0xe8b896, 0xd9a47e, 0xc98f68, 0xf0c6a6], SAC = [0x17110d, 0x2a1c12, 0x3c2716, 0x5a3a20, 0x1c1c1e];
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide });
mat.onBeforeCompile = (s) => {
  s.vertexShader = 'varying float vD; varying vec3 vR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vD=color.a*7.99988; vR=position;');
  s.fragmentShader = `varying float vD; varying vec3 vR; float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }\n` + s.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>
      { float u=vR.x+vR.z*.6, w=vR.y; vec3 c=diffuseColor.rgb; int t=int(vD+.5);
        if(t==2){ float a=smoothstep(.35,.5,abs(fract(u*14.)-.5)), b=smoothstep(.35,.5,abs(fract(w*14.)-.5)); c*=1.-.32*a-.32*b; c+=.16*(step(.47,abs(fract(u*14.+.5)-.5))+step(.47,abs(fract(w*14.+.5)-.5))); }
        if(t==3){ c=mix(c,vec3(.82,.8,.75),.75*smoothstep(.22,.26,abs(fract(w*17.)-.5))); }
        if(t==5){ vec3 g=vR*34.; vec3 i=floor(g); vec2 q=fract(g.xy+vec2(h3(i.zzz)*.5,0.))-.5; float r=length(q), p=.24+.07*cos(atan(q.y,q.x)*5.); float k=step(.35,h3(vec3(i.xy,3.))); c=mix(c,mix(vec3(.9,.82,.7),c*1.9+.1,h3(vec3(i.yx,1.))),k*smoothstep(p+.05,p-.05,r)*.55); c=mix(c,vec3(.85,.6,.2),k*smoothstep(.09,.06,r)*.6); }
        if(t>0&&t<4||t==5) c*=.9+.2*n3(vR*vec3(420.,420.,420.))*n3(vR*22.)+.06*n3(vR*8.);
        if(t==0) c*=.95+.08*n3(vR*60.)+.04*n3(vR*300.);
        if(t==4) c*=.7+.6*n3(vec3(vR.x*260.,vR.y*26.,vR.z*260.));
        diffuseColor.rgb=c; }`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=vD<.5?.56:vD>5.5?.08:vD>3.5&&vD<4.5?.5:.9;');
};
// ---- ayrıntı düzeyi: orta ve uzak hal baştan hazırdır; yakın hal gerektikçe işçide örülür, uzaklaşınca bırakılır
const TUM = new Set(), LV = new THREE.Vector3(), bekleyen = new Map(); let isci = null, sayac = 0, kareNo = 0;
function iste(i) {
  if (i.istek) return; i.istek = ++sayac;
  if (isci === null) { try { isci = new Worker(new URL('./insanIsci.js', import.meta.url), { type: 'module' }); isci.onmessage = ({ data: { no, d } }) => { const k = bekleyen.get(no); bekleyen.delete(no); k?.yakinGel(geoYap(d)); }; isci.onerror = () => { isci = false; for (const k of bekleyen.values()) k.istek = 0; bekleyen.clear(); }; } catch { isci = false; } }
  if (isci) { bekleyen.set(i.istek, i); isci.postMessage({ no: i.istek, o: i.o }); } else i.yakinGel(geoYap(insanGeo(i.o, 1))); // işçi yoksa kare başına bir kişi
}
export function insanLod(kp) {
  kareNo++; const y2 = (10 * A.lod) ** 2, o2 = (22 * A.lod) ** 2, is2 = (17 * A.lod) ** 2; let en = null, ed = is2;
  for (const i of TUM) {
    let g = i.grup; LV.copy(g.position); while ((g = g.parent) && g.parent) LV.applyMatrix4(g.matrix); const u = i.uz = LV.distanceToSquared(kp), gor = i.grup.visible, d = u < y2 && i.yakinM ? 0 : u < o2 ? 1 : 2;
    i.golgeM.castShadow = u < 484 * A.lod; /* 22 m ötesinde gölge seçilmez */ if (i.duzey !== d) { i.duzey = d; if (i.yakinM) i.yakinM.visible = d === 0; i.ortaM.visible = d === 1; i.golgeM.layers.mask = d === 2 ? 14 : 12; }
    if (gor && !i.istek && u < ed) { ed = u; en = i; } if (i.yakinM && u > 1600) i.yakinBirak();
  }
  if (en && bekleyen.size < 2) iste(en);
}
// yakındakilerin hepsi hazır olana kadar bekler (ekran görüntüsü denemeleri için)
export const insanBekleyen = () => bekleyen.size;

const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), V4 = new THREE.Vector3(), V5 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), ASAGI = new THREE.Vector3(0, -1, 0);
export class Insan {
  constructor(o) {
    this.o = o; const bones = K.map(() => new THREE.Bone()); K.forEach((k, i) => { const p = k[1] < 0 ? [0, 0, 0] : K[k[1]].slice(2); bones[i].position.set(k[2] - p[0], k[3] - p[1], k[4] - p[2]); if (k[1] >= 0) bones[k[1]].add(bones[i]); });
    bones[ID.kolL].rotation.z = KA; bones[ID.kolR].rotation.z = -KA; bones[ID.bacL].rotation.z = BA; bones[ID.bacR].rotation.z = -BA; const kap = this.kap = new THREE.Group(); kap.add(bones[0]); kap.updateMatrixWorld(true); const isk = this.isk = new THREE.Skeleton(bones), g = insanGeo; this.kap = kap; this.ortaM = this.kur(geoYap(g(o, 2.3)), 1); this.golgeM = this.kur(geoYap(g(o, 3.4)), 2); this.golgeM.layers.mask = 12; this.golgeM.castShadow = true;
    { const eski = isk.update; isk.update = () => { if (this.degisti) { this.degisti = false; eski.call(isk); } }; } bones[ID.bas].position.y -= 0.02; this.duzey = 1; this.degisti = this.kirli = true; this.no = o.tohum; TUM.add(this);
    this.k = Object.fromEntries(K.map((k, i) => [k[0], bones[i]])); this.kokY = 0.93; this.grup = new THREE.Group(); this.grup.add(kap); this.durgun(this.grup); this.cocuk = o.tur === 'cocuk'; const s = this.cocuk ? (o.boy ?? 0.72) : (o.boy ?? 1); kap.scale.setScalar(s); this.s = s; if (this.cocuk) this.k.bas.scale.setScalar(1.28); this.faz = o.tohum * 1.7; this.poz = 'dur';
  }
  kur(g, katman) { const m = new THREE.SkinnedMesh(g, mat); this.kap.add(m); m.bind(this.isk, new THREE.Matrix4()); m.boundingSphere = g.boundingSphere.clone(); m.receiveShadow = true; m.matrixAutoUpdate = false; m.layers.set(katman); return m; }
  yakinGel(g) { if (!TUM.has(this)) return g.dispose(); this.yakinM = this.kur(g, 1); this.yakinM.visible = false; this.kirli = true; }
  yakinBirak() { this.kap.remove(this.yakinM); this.yakinM.geometry.dispose(); this.yakinM = null; this.istek = 0; }
  // kımıldamayan insanın 17 kemiği her karede yeniden çarpılmaz
  durgun(g) { const son = new THREE.Matrix4(), ust = THREE.Object3D.prototype.updateMatrixWorld; g.matrixAutoUpdate = false; g.updateMatrixWorld = (zorla) => { if (!g.visible) return; g.updateMatrix(); if (!zorla && !this.kirli && son.equals(g.matrix)) return; son.copy(g.matrix); this.kirli = false; this.degisti = true; ust.call(g, true); }; }
  // uzaktaki insanın duruşu seyrek yenilenir; false: bu karede duruş değişmedi
  sira() { const u = this.uz ?? 0, n = u < 196 * A.lod ? 1 : u < 900 * A.lod ? 2 : 4; return n < 2 || (kareNo + this.no) % n === 0; }
  sil() { TUM.delete(this); this.ortaM.geometry.dispose(); this.golgeM.geometry.dispose(); this.yakinM?.geometry.dispose(); this.isk.dispose(); }
  sifir() { this.kirli = true; for (const b of Object.values(this.k)) b.rotation.set(0, 0, 0); this.k.kok.position.set(0, this.kokY, 0); }
  otur(t, ic = 0) { if (!this.sira()) return false; // kalça yüksekliği dışarıdan ayarlanır (grup.y = oturak - kalça)
    const k = this.k, f = this.faz; this.sifir(); k.bacL.rotation.x = k.bacR.rotation.x = -1.5; k.bacL.rotation.z = 0.1; k.bacR.rotation.z = -0.1; k.dizL.rotation.x = 1.5; k.dizR.rotation.x = 1.42;
    k.bel.rotation.x = 0.1 + Math.sin(t * 0.7 + f) * 0.02; k.gogus.rotation.x = 0.06 + Math.sin(t * 1.5 + f) * 0.012; k.bas.rotation.y = Math.sin(t * 0.31 + f) * 0.5 + Math.sin(t * 0.83 + f * 2) * 0.15; k.bas.rotation.x = Math.sin(t * 0.5 + f) * 0.07 - 0.05;
    k.kolL.rotation.set(-0.75, 0, 0.12); k.dirL.rotation.x = -0.95; k.kolR.rotation.set(-0.75 - ic * 0.35, 0, -0.12 + ic * 0.1); k.dirR.rotation.set(-0.95 - ic * 1.2, 0, ic * 0.3); if (!ic) { const j = Math.max(0, Math.sin(t * 0.42 + f)) ** 6; k.dirR.rotation.x -= j * 0.6; k.dirR.rotation.y = Math.sin(t * 6 + f) * 0.3 * j; }
  }
  // eli hedefe uzat: iki kemikli çözüm (hedef: gövde uzayında, ölçeksiz)
  uzan(L, tx, ty, tz) {
    const s = L === 'L' ? 1 : -1, S = V1.set(s * 0.179, 1.385, 0), T = V2.set(tx, ty, tz).sub(S), A = 0.272, B = 0.32, d = Math.min(A + B - 0.004, Math.max(0.12, T.length())); T.normalize();
    const ca = (A * A + d * d - B * B) / (2 * A * d), dir = V3.set(s * 0.45, -1, -0.15); dir.addScaledVector(T, -dir.dot(T)).normalize(); const ust = V4.copy(T).multiplyScalar(ca).addScaledVector(dir, Math.sqrt(Math.max(0, 1 - ca * ca))), on = V5.copy(T).multiplyScalar(d).addScaledVector(ust, -A).normalize();
    const q = this.k['kol' + L].quaternion.setFromUnitVectors(ASAGI, ust); this.k['dir' + L].quaternion.setFromUnitVectors(ASAGI, on).premultiply(Q1.copy(q).invert());
  }
  sur(t, d = 0) { if (!this.sira()) return false;
    const k = this.k, s = this.s; this.sifir(); k.bacL.rotation.x = k.bacR.rotation.x = -1.32; k.bacL.rotation.z = 0.12; k.bacR.rotation.z = -0.12; k.dizL.rotation.x = 0.75; k.dizR.rotation.x = 0.8; if (this.cocuk) k.bel.rotation.x = 0.16;
    const a = -d * 0.9, on = this.cocuk ? 0.12 : 0; for (const [L, b] of [['L', 0], ['R', Math.PI]]) { const x = Math.cos(b + a) * 0.135, u = Math.sin(b + a) * 0.135; this.uzan(L, x / s, (0.735 + u * 0.58 - 0.44 + (this.cocuk ? 0.03 : -0.01)) / s + 0.85, (0.075 + 0.38 + u * 0.8 - 0.02) / s - on); }
    k.bas.rotation.y = d * 0.4;
  }
  // mini araçta oturuş: eller gidonda ya da direksiyonda, ayaklar basamakta (ölçüler metre, oturağa göre)
  bin(t, p, d = 0) { if (!this.sira()) return false;
    const k = this.k, s = this.s, f = this.faz, by = (y) => y / s + 0.85; this.sifir();
    const dy = 0.9 - by(p.ayY) - 0.09, dz = p.ayZ / s, A = 0.41, B = 0.4, u = Math.min(A + B - 0.005, Math.max(0.12, Math.hypot(dy, dz))), yon = Math.atan2(dz, dy), ust = yon + Math.acos(clamp((A * A + u * u - B * B) / (2 * A * u), -1, 1)), alt = yon - Math.acos(clamp((B * B + u * u - A * A) / (2 * B * u), -1, 1));
    for (const [L, q] of [['L', 1], ['R', -1]]) { k['bac' + L].rotation.set(-ust, 0, q * p.ac); k['diz' + L].rotation.x = ust - alt; k['ay' + L].rotation.x = alt; }
    for (const [L, b] of [['L', 0], ['R', Math.PI]]) { if (p.teker) { const a = b - d * 0.9; this.uzan(L, Math.cos(a) * p.teker / s, by(p.elY + Math.sin(a) * p.teker * 0.7), (p.elZ + Math.sin(a) * p.teker * 0.7) / s); } else { const q = b ? -1 : 1, a = d * 0.5; this.uzan(L, q * p.elX * Math.cos(a) / s, by(p.elY), (p.elZ - q * p.elX * Math.sin(a)) / s); } }
    k.bas.rotation.set(0.05, d * 0.4 + Math.sin(t * 0.6 + f) * 0.16, 0);
  }
  // iki duruş arasında yumuşak geçiş
  karis(a, b, w) { const l = Object.values(this.k); a(); const q = l.map(x => x.quaternion.clone()), y = this.k.kok.position.y; b(); l.forEach((x, i) => x.quaternion.copy(q[i].slerp(x.quaternion, w))); this.k.kok.position.y = lerp(y, this.k.kok.position.y, w); }
  yuru(t, h = 1, kol = 1) { if (!this.sira()) return false; const k = this.k, a = t * 5.2 * h + this.faz, s = Math.sin(a), c = Math.cos(a), g = Math.min(1, h); this.sifir(); k.kok.position.y = this.kokY - 0.018 * g + Math.abs(c) * 0.025 * g; k.bacL.rotation.x = -s * 0.5 * g; k.bacR.rotation.x = s * 0.5 * g; k.dizL.rotation.x = Math.max(0, c) * 0.85 * g + 0.06; k.dizR.rotation.x = Math.max(0, -c) * 0.85 * g + 0.06; k.ayL.rotation.x = -0.12 * s * g; k.ayR.rotation.x = 0.12 * s * g; k.kolL.rotation.set(s * 0.42 * g * kol, 0, 0.07); k.kolR.rotation.set(-s * 0.42 * g * kol, 0, -0.07); k.dirL.rotation.x = -0.25 - Math.max(0, -s) * 0.25; k.dirR.rotation.x = -0.25 - Math.max(0, s) * 0.25; k.gogus.rotation.y = s * 0.07 * g; k.kok.rotation.y = -s * 0.06 * g; }
  dur(t) { if (!this.sira()) return false; const k = this.k, f = this.faz; this.sifir(); k.gogus.rotation.x = Math.sin(t * 1.4 + f) * 0.015; k.kolL.rotation.z = 0.08; k.kolR.rotation.z = -0.08; k.dirL.rotation.x = k.dirR.rotation.x = -0.18; k.bas.rotation.y = Math.sin(t * 0.37 + f) * 0.45; k.kok.rotation.z = Math.sin(t * 0.3 + f) * 0.012; }
  dengede(t, h) { this.yuru(t, h, 0.2); const k = this.k; k.kolL.rotation.set(-0.2 + Math.sin(t * 2.1) * 0.25, 0, 1.9 + Math.sin(t * 1.7) * 0.35); k.kolR.rotation.set(-0.2 + Math.cos(t * 1.9) * 0.25, 0, -1.9 - Math.cos(t * 1.5) * 0.35); k.dirL.rotation.x = k.dirR.rotation.x = -0.35; k.bel.rotation.z = Math.sin(t * 1.3) * 0.1; }
}
export function rastgeleInsan(r, tur) {
  tur ||= r.s(['erkek', 'kadin', 'cocuk']); const co = tur === 'cocuk', kad = tur === 'kadin', ust = r.s(co ? [0xe8483a, 0x3a86d8, 0xf0c030, 0x4aa858, 0xe878a8, 0xf08030, 0xfafafa] : kad ? [0x8a2f4a, 0x3f6a8a, 0x6a4a8a, 0xb85a3a, 0x3f7a62, 0xd8c8a8, 0xa83a3a] : [0xe8e6de, 0x4a6a92, 0x7a8a5a, 0x8a3a32, 0x35424f, 0xb8a888, 0x5f7f9f]);
  const yas = r(); return { tur, tohum: r.i(1, 9999), ten: r.s(TEN), sac: !co && yas > 0.75 ? 0x8a8782 : r.s(SAC), ust, alt: r.s(co ? [0x2f4a7a, 0x6a5238, 0x384048] : [0x23262d, 0x2e3a52, 0x4a4238, 0x5a5a5c]), ayak: r.s([0x1c1714, 0x3a2618, 0x2a2a30, 0x5a3a22]), biyik: tur === 'erkek' && r() < 0.65, sapka: tur === 'erkek' && yas > 0.6 && r() < 0.7 ? r.s([0x3a3a3c, 0x5a4a38, 0x4a5058]) : 0, ortu: kad && r() < 0.5 ? r.s([0xe8dcc8, 0xc83a4a, 0x2f7a8a, 0xe8b8c8, 0x6a4a9a, 0xf0e8f0]) : 0, uzunKol: !co && r() < 0.6, kilo: co ? 0 : r.r(0, 0.6), boy: co ? r.r(0.62, 0.8) : kad ? r.r(0.92, 0.98) : r.r(0.97, 1.05) };
}
