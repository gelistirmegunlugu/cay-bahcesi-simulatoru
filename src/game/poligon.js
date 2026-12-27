// Havalı tüfekle balon atışı
import * as THREE from 'three';
import { torna, rng, clamp } from '../core/geo.js';

const RENK = [0xe8202c, 0xf5c518, 0x1f77d8, 0x2faa4a, 0xf27a1a, 0xe85aa8, 0xffffff, 0x8a3fc0];
export class Poligon {
  constructor(sahne, kam, yer, ses, parca, duman, olay) {
    Object.assign(this, { sahne, kam, yer, ses, parca, duman, olay, aktif: false, mermi: 0, isabet: 0, bekle: 0, nis: 0, t: 0, nefes: 1 });
    const g = torna([[0, -0.142], [0.012, -0.146], [0.016, -0.137], [0.008, -0.128], [0.03, -0.112], [0.066, -0.072], [0.094, -0.02], [0.104, 0.03], [0.095, 0.078], [0.064, 0.115], [0.03, 0.13], [0, 0.133]], 24); this.S = 5; this.N = 8;
    this.im = new THREE.InstancedMesh(g, new THREE.MeshPhysicalMaterial({ roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 }), 40); this.im.castShadow = this.im.receiveShadow = true; this.im.frustumCulled = false; sahne.add(this.im); const p = yer.pano, r = rng(5);
    this.b = Array.from({ length: 40 }, (_, i) => ({ x: p.x - p.w / 2 + (i % 8 + 0.5) * p.w / 8 + r.r(-0.03, 0.03), y: p.y - p.h / 2 + (Math.floor(i / 8) + 0.5) * p.h / 5 + r.r(-0.02, 0.02), z: p.z - 0.12, var: true, s: r.r(0.9, 1.1), f: r() * 6, renk: r.s(RENK) })); this.b.forEach((b, i) => this.im.setColorAt(i, new THREE.Color(b.renk)));
    this.el = yer.tufek.kur(true); this.el.traverse(m => { m.castShadow = false; }); this.el.visible = false; kam.add(this.el); this.izler = new THREE.InstancedMesh(new THREE.CircleGeometry(0.008, 8), new THREE.MeshBasicMaterial({ color: 0x0c0c0c, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide }), 60); this.izler.count = 0; this.izler.frustumCulled = false; this.iz = 0; sahne.add(this.izler); this.m4 = new THREE.Matrix4(); this.sal = new THREE.Vector2();
  }
  basla() { this.aktif = true; this.mermi = 10; this.isabet = 0; this.bekle = 0.4; this.b.forEach(b => { b.var = true; }); this.el.visible = true; this.nefes = 1; }
  bitir() { this.aktif = false; this.el.visible = false; }
  ates() {
    if (!this.aktif || this.bekle > 0 || this.mermi <= 0) return; this.mermi--; this.bekle = 1.25; this.tep = 1; this.ses.cal('tufek', { hacim: 0.95 }); setTimeout(() => this.ses.cal('kirma', { hacim: 0.45 }), 260);
    const o = new THREE.Vector3(), d = new THREE.Vector3(); this.kam.getWorldPosition(o); this.kam.getWorldDirection(d); const p = this.yer.pano, z = p.z - 0.12, k = (z - o.z) / d.z; if (!(k > 0)) return; const x = o.x + d.x * k, y = o.y + d.y * k - 0.012; const na = new THREE.Vector3(0, 0, -0.8).applyMatrix4(this.kam.matrixWorld); for (let i = 0; i < 3; i++) this.duman.ekle(na.x, na.y - 0.03, na.z, { vx: d.x * 1.2, vy: 0.15, vz: d.z * 1.2, b0: 0.02, b1: 0.2, al: 0.2, o: 0.35 });
    setTimeout(() => { let v = null, m = 1; for (const b of this.b) if (b.var) { const q = Math.hypot((x - b.x) / 0.108, (y - b.y - 0.01) / 0.138) / b.s; if (q < m) { m = q; v = b; } }
      if (v) { v.var = false; this.isabet++; const c = new THREE.Vector3(v.x, v.y, v.z); this.parca.patlat(c, v.renk); this.ses.cal('patlama', { pos: c, hacim: 1, yakin: 7 }); this.olay.vurdu?.(this.isabet); }
      else { const ic = Math.abs(x - p.x) < p.w / 2 + 0.1 && Math.abs(y - p.y) < p.h / 2 + 0.06; if (ic) { this.izler.setMatrixAt(this.iz % 60, this.m4.makeTranslation(x, y, p.z - 0.002)); this.iz++; this.izler.count = Math.min(60, this.iz); this.izler.instanceMatrix.needsUpdate = true; } this.ses.cal('tahta', { pos: { x, y, z }, hacim: ic ? 0.8 : 0.25, yakin: 5 }); this.olay.iska?.(); }
      if (this.mermi === 0) setTimeout(() => this.aktif && this.olay.bitti?.(this.isabet), 1100); }, 75);
  }
  guncelle(dt, t, giris) {
    this.t += dt; const c = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(); this.b.forEach((b, i) => { const w = Math.sin(t * 1.7 + b.f) * 0.09 + Math.sin(t * 3.1 + b.f * 2) * 0.04; this.im.setMatrixAt(i, this.m4.compose(c.set(b.x, b.y, b.z), q.setFromEuler(e.set(w * 0.6, 0, Math.PI * 0 + w)), s.setScalar(b.var ? b.s : 0))); }); this.im.instanceMatrix.needsUpdate = true;
    if (!this.aktif) return 70; this.bekle -= dt; this.tep = (this.tep || 0) * Math.exp(-dt * 9); this.nis += ((giris.nisan ? 1 : 0) - this.nis) * Math.min(1, dt * 9); const n = this.nis, tut = giris.tut && this.nefes > 0; this.nefes = clamp(this.nefes + (tut ? -dt * 0.28 : dt * 0.2)); const g = (tut ? 0.12 : 1) * (0.55 + n * 0.45);
    this.sal.set((Math.sin(t * 0.9) * 0.0042 + Math.sin(t * 2.3) * 0.0016) * g, (Math.sin(t * 1.25) * 0.0048 + Math.cos(t * 2.9) * 0.0013) * g);
    // namlu kırma (doldurma) hareketi
    const k = clamp((1.25 - this.bekle) / 1.25), kr = this.bekle > 0 && this.mermi >= 0 && this.tep !== undefined && k > 0.16 && k < 0.92 ? Math.sin((k - 0.16) / 0.76 * Math.PI) ** 0.7 : 0; this.el.userData.namlu.rotation.x = -kr * 0.85;
    const y = 1 - n; this.el.position.set(0.15 * y + this.sal.x * 2 + kr * 0.03, -0.0455 - 0.115 * y - kr * 0.09, -0.36 - 0.08 * y + this.tep * 0.045); this.el.rotation.set(this.tep * 0.035 + kr * 0.28, 0.05 * y, kr * 0.22 - 0.02 * y); return 70 - 34 * n;
  }
}
