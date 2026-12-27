// Su havuzu ve içine girilip suda yürünen şeffaf balonlar
import * as THREE from 'three';
import { A } from '../core/ayar.js';
import { HAVUZ as H } from '../world/layout.js';
import { M, camYap, zamanU } from '../core/malzeme.js';
import { Takim, boru, silindir, loft, rng, clamp, lerp } from '../core/geo.js';
import { doku, n1, n2, n3 } from '../core/dokular.js';
import { Insan, rastgeleInsan } from '../world/insan.js';

const RB = 1.05, SY = H.su, BATIK = 0.13, UP = new THREE.Vector3(0, 1, 0);
export class SuBalonu {
  constructor(sahne, ses, duman) {
    Object.assign(this, { sahne, ses, duman, oyuncu: null, b: [], sure: 0 }); const w = H.x1 - H.x0 + 0.3, d = H.z1 - H.z0 + 0.3, cx = (H.x0 + H.x1) / 2, cz = (H.z0 + H.z1) / 2;
    // taban: mavi branda + su ışığı oyunları
    const tm = new THREE.MeshStandardMaterial({ color: 0x2f9fdc, roughness: 0.8, map: M.pvc.map }); tm.onBeforeCompile = (s) => { s.uniforms.uZ = zamanU; s.vertexShader = 'varying vec3 wP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n wP=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = `varying vec3 wP; uniform float uZ; float kos(vec2 p){ float r=0.; for(int i=0;i<3;i++){ p+=vec2(sin(p.y*1.7+uZ*.9),cos(p.x*1.9-uZ*.7))*.6; r+=abs(.5/ (sin(p.x*2.1)+cos(p.y*2.3)+2.35)); p*=1.35; } return pow(r*.62,4.);} \n` + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb*=.72+min(kos(wP.xz*1.25),2.4)*.55;'); };
    const tg = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), uv = tg.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d); const t = new THREE.Mesh(tg, tm); t.position.set(cx, 0.03, cz); t.receiveShadow = true; sahne.add(t);
    // su yüzeyi
    const dk = doku((u, v, o) => { o.h = n1(u * 2, v * 2) * 1.6 + n2(u * 2, v * 2) * 0.8 + n3(u, v) * 0.12; o.r = o.g = o.b = 255; }, { boy: 512, metre: 1, kuvvet: 5 }); dk.normalMap.repeat.set(1, 1);
    this.uB = { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, 0, 0)) };
    const sm = new THREE.MeshPhysicalMaterial({ color: 0x1c86c4, transparent: true, opacity: 0.72, roughness: 0.045, metalness: 0, normalMap: dk.normalMap, normalScale: new THREE.Vector2(0.4, 0.4), envMapIntensity: 1.5, clearcoat: 0.6, clearcoatRoughness: 0.02 }); sm.onBeforeCompile = (s) => { s.uniforms.uZ = zamanU; s.uniforms.uB = this.uB;
      s.vertexShader = `uniform float uZ; uniform vec4 uB[5]; varying vec3 wP; float yk(vec2 p){ float y=sin(p.x*1.3+uZ*1.5)*.011+sin(p.y*1.7-uZ*1.8)*.01+sin((p.x+p.y)*2.6+uZ*2.6)*.006; for(int i=0;i<5;i++){ float d=distance(p,uB[i].xy); y+=sin(d*7.-uZ*8.)*exp(-d*.75)*.055*uB[i].z*smoothstep(.2,1.,d); y-=exp(-d*d*1.7)*.05*uB[i].w; } return y; }\n` + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec2 q=(modelMatrix*vec4(position,1.)).xz; vec3 objectNormal=normalize(vec3(yk(q-vec2(.06,0.))-yk(q+vec2(.06,0.)),.12,yk(q-vec2(0.,.06))-yk(q+vec2(0.,.06))));').replace('#include <begin_vertex>', 'vec3 transformed=position; transformed.y+=yk(q); wP=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = 'uniform float uZ; varying vec3 wP;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', `{ vec3 a=texture2D(normalMap,wP.xz*.19+uZ*vec2(.018,.011)).xyz*2.-1.; vec3 b=texture2D(normalMap,wP.zx*.31-uZ*vec2(.013,.021)).xyz*2.-1.; vec2 g=(a.xy+b.xy)*normalScale.x*.5; normal=normalize(normal+(viewMatrix*vec4(g.x,0.,-g.y,0.)).xyz); }`).replace('#include <opaque_fragment>', 'float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.); diffuseColor.a=clamp(mix(.42,.96,fr)+max(totalSpecular.r,totalSpecular.b)*.3,0.,1.);\n#include <opaque_fragment>'); };
    const sg = new THREE.PlaneGeometry(w, d, A.lod < 0.7 ? 50 : 100, A.lod < 0.7 ? 55 : 110).rotateX(-Math.PI / 2); sg.deleteAttribute('uv1'); this.su = new THREE.Mesh(sg, sm); this.su.position.set(cx, SY, cz); this.su.receiveShadow = true; this.su.renderOrder = 1; sahne.add(this.su);
    // balonlar
    const bm = this.bm = new THREE.MeshPhysicalMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.2, roughness: 0.05, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false, normalMap: dk.normalMap, normalScale: new THREE.Vector2(0.12, 0.12) }); camYap(bm, 0.045, 0.62);
    const T = new Takim(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; T.ekle(M.cam, boru(Array.from({ length: 20 }, (_, k) => { const f = 0.1 + k / 19 * (Math.PI - 0.2); return [Math.sin(f) * Math.cos(a) * RB, Math.cos(f) * RB, Math.sin(f) * Math.sin(a) * RB]; }), 0.006, 30, 5), undefined, undefined, undefined, 0xffffff); }
    // fotoğraftaki yeşil fermuar şeridi
    const f = []; for (let k = 0; k <= 26; k++) { const q = 0.75 + k / 26 * 1.45, g = 0.075 * Math.min(1, Math.sin(k / 26 * Math.PI) * 5 + 0.2); f.push([-1, 1].map(s => [Math.sin(q) * Math.cos(s * g) * (RB + 0.008), Math.cos(q) * (RB + 0.008), Math.sin(q) * Math.sin(s * g) * (RB + 0.008)])); } const ym = new THREE.MeshStandardMaterial({ color: 0x23d32a, roughness: 0.45, side: THREE.DoubleSide, vertexColors: true }); T.ekle(ym, loft(f, {})); T.ekle(M.plastik, silindir(0.03, 0.03, 0.03, 12), [Math.sin(2.35) * RB, Math.cos(2.35) * RB, 0], [0, 0, -2.35], 1, 0xc02020);
    for (const y of [-1, 1]) T.ekle(M.cam, new THREE.CircleGeometry(0.13, 20).rotateX(y * -Math.PI / 2), [0, y * (RB - 0.004), 0]);
    const dik = T.kur({ golge: false }), kg = new THREE.SphereGeometry(RB, 44, 30), uv2 = kg.attributes.uv; for (let i = 0; i < uv2.count; i++) uv2.setXY(i, uv2.getX(i) * 3, uv2.getY(i) * 2); const r = rng(66);
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(), top = new THREE.Group(), m = new THREE.Mesh(kg, bm); m.renderOrder = 3; top.add(m, dik.clone()); g.add(top); sahne.add(g); const b = { i, g, top, m, x: lerp(H.x0 + 2.5, H.x1 - 2.5, (i + 0.5) / 4), z: i === 0 ? H.z1 - 1.7 : lerp(H.z0 + 3, H.z1 - 4, r()), vx: 0, vz: 0, ax: 0, az: 0, donus: new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, 0)), denge: 0, dus: 0, yon: r() * 6, hs: 0 }; if (i === 0) b.x = 30; if (i) { const k = new Insan(rastgeleInsan(r, 'cocuk')); g.add(k.grup); b.kisi = k; } this.b.push(b); }
  }
  bin() { this.oyuncu = this.b[0]; this.sure = 100; this.oyuncu.denge = this.oyuncu.dus = 0; this.ses.cal('gicir', { hacim: 0.5 }); this.ses.cal('sicrama', { hacim: 0.4 }); }
  in() { this.oyuncu = null; }
  guncelle(dt, t, giris, kam) {
    const uzak = Math.hypot(kam.x - 30, kam.z + 20); if (uzak > 55 && !this.oyuncu) return; const L = this.b;
    if (this.oyuncu) { this.sure -= dt; }
    for (const b of L) {
      let ax = 0, az = 0; const o = b === this.oyuncu; if (o) { if (b.dus <= 0) { ax = giris.x * (giris.hizli ? 2.5 : 1.7); az = giris.z * (giris.hizli ? 2.5 : 1.7); } } else if (b.kisi) { if ((b.hs -= dt) < 0) { b.hs = 1.5 + Math.random() * 3.5; b.yon += (Math.random() - 0.5) * 2.6; b.gz = Math.random() < 0.16 ? 0 : 0.5 + Math.random() * 0.8; if (Math.random() < 0.12) this.ses.cal('ciglik', { pos: { x: b.x, y: 1.4, z: b.z }, hacim: 0.3, yakin: 2.5 }); } ax = Math.sin(b.yon) * b.gz; az = Math.cos(b.yon) * b.gz; }
      const dx = ax - b.ax, dz = az - b.az; b.ax += dx * Math.min(1, dt * 5); b.az += dz * Math.min(1, dt * 5); const s = Math.exp(-dt * 0.75); b.vx = (b.vx + b.ax * dt) * s; b.vz = (b.vz + b.az * dt) * s; b.x += b.vx * dt; b.z += b.vz * dt;
      if (o && b.dus <= 0) { b.denge += (Math.hypot(dx, dz) * 0.33 + (giris.hizli && (giris.x || giris.z) ? 0.35 : 0)) * dt; b.denge = Math.max(0, b.denge - dt * 0.16); if (b.denge > 1) this.devril(b); } if (b.dus > 0) { b.dus -= dt; if (b.dus <= 0) b.denge = 0.15; }
      for (const [nx, nz, k] of [[1, 0, H.x0 + 0.25], [-1, 0, -H.x1 + 0.25], [0, 1, H.z0 + 0.25], [0, -1, -H.z1 + 0.25]]) { const d = b.x * nx + b.z * nz - k - RB; if (d < 0) { b.x -= nx * d; b.z -= nz * d; const v = b.vx * nx + b.vz * nz; if (v < 0) { b.vx -= nx * v * 1.6; b.vz -= nz * v * 1.6; b.yon += 2; if (v < -0.5) this.tos(b, -v); } } }
    }
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const a = L[i], b = L[j]; let nx = b.x - a.x, nz = b.z - a.z; const d = Math.hypot(nx, nz) || 0.1; if (d < RB * 2) { nx /= d; nz /= d; const p = (RB * 2 - d) / 2; a.x -= nx * p; a.z -= nz * p; b.x += nx * p; b.z += nz * p; const v = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (v < 0) { a.vx += nx * v * 0.9; a.vz += nz * v * 0.9; b.vx -= nx * v * 0.9; b.vz -= nz * v * 0.9; if (v < -0.35) { this.tos(a, -v); this.tos(b, -v, 1); } } } }
    const q = new THREE.Quaternion(); for (const b of L) { const v = Math.hypot(b.vx, b.vz), y = SY + RB - BATIK + Math.sin(t * 1.6 + b.i * 2) * 0.022 + Math.sin(t * 2.7 + b.i) * 0.012; b.y = y; b.g.position.set(b.x, y, b.z); const as = Math.hypot(b.ax, b.az), hz = v * 1.25 + as * 0.25; if (hz > 0.02) { const yx = as > 0.2 ? b.ax / as : b.vx / (v || 1), yz = as > 0.2 ? b.az / as : b.vz / (v || 1); b.donus.premultiply(q.setFromAxisAngle(new THREE.Vector3(yz, 0, -yx), hz * dt / RB)).normalize(); } b.top.quaternion.copy(b.donus); b.top.scale.set(1.012, 0.985 + Math.sin(t * 3 + b.i) * 0.004, 1.012); b.hz = hz;
      this.uB.value[b.i].set(b.x, b.z, Math.min(1, 0.25 + v * 0.8), 1);
      if (b.kisi && uzak < 45) { b.kisi.grup.position.y = -RB + 0.05; b.kisi.grup.rotation.y = Math.atan2(b.ax, b.az); b.kisi.dengede(t * 0.8 + b.i, Math.min(1.1, 0.2 + as * 0.75)); }
      if (v > 0.7 && Math.random() < v * dt * 5) this.duman.ekle(b.x + (Math.random() - 0.5) * 1.4, SY + 0.04, b.z + (Math.random() - 0.5) * 1.4, { vx: b.vx * 0.5, vy: 0.7 + Math.random() * 0.6, vz: b.vz * 0.5, g: 5, r: [0.9, 0.96, 1], b0: 0.05, b1: 0.16, al: 0.55, o: 0.5 }); }
    if (this.ses.c && !this.sl) { this.sl = this.ses.dongu('su', { pos: { x: 30, y: 0.6, z: -19 }, hacim: 0.5, yakin: 4, dusus: 1.6 }); this.si = this.ses.dongu('su', { hacim: 0 }); } if (this.si) { const o = this.oyuncu; this.si.hacim(o ? 0.18 + Math.hypot(o.vx, o.vz) * 0.25 : 0); if (o && o.hz > 0.6 && Math.random() < dt * 0.9) this.ses.cal('gicir', { hacim: 0.13 }); }
  }
  tos(b, v, sessiz) { if (b === this.oyuncu) { b.denge += v * 0.45; if (b.denge > 1 && b.dus <= 0) this.devril(b); } if (!sessiz) { this.ses.cal('gicir', { pos: { x: b.x, y: 1.2, z: b.z }, hacim: Math.min(0.6, v * 0.4) }); this.ses.cal('sicrama', { pos: { x: b.x, y: 0.7, z: b.z }, hacim: Math.min(0.5, v * 0.25) }); } }
  devril(b) { b.dus = 1.9; b.denge = 0; this.ses.cal('sicrama', { hacim: 0.7 }); this.ses.cal('gicir', { hacim: 0.6 }); this.dustu?.(); for (let i = 0; i < 24; i++) { const a = Math.random() * 6.28; this.duman.ekle(b.x + Math.cos(a) * 0.8, SY + 0.05, b.z + Math.sin(a) * 0.8, { vx: Math.cos(a) * 1.2, vy: 1.6 + Math.random(), vz: Math.sin(a) * 1.2, g: 6, r: [0.9, 0.96, 1], b0: 0.06, b1: 0.25, al: 0.6, o: 0.8 }); } }
}
export { RB };
void clamp;
