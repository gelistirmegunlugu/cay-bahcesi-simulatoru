// Aynı eşyadan çok sayıda: yakındakiler tam, uzaktakiler sade geometriyle, hepsi birkaç çizimde.
// Gölge ve zemin yansıması her zaman sade geometriyi kullanır.
import * as THREE from 'three';
import { A } from './ayar.js';

const V = new THREE.Vector3(), HEPSI = [];
export const ornekGuncelle = (kam) => { for (const o of HEPSI) o.guncelle(kam); };
export class Ornekler {
  // yakin, uzak: Takim.kur() grupları; yer: Matrix4 listesi; mesafe: tam geometri kaç metreye kadar
  constructor(sahne, yakin, uzak, yer, { mesafe = 9, yansima = false, acik = true, gorus = 1e9 } = {}) {
    this.yer = yer; this.n = yer.length; this.m2 = (mesafe * A.lod) ** 2; this.g2 = gorus ** 2; this.acik = new Uint8Array(this.n).fill(acik ? 1 : 0); this.dz = new Int8Array(this.n).fill(-1); this.p = yer.map(m => new THREE.Vector3().setFromMatrixPosition(m));
    const kure = (g) => { const s = new THREE.Sphere(); g.computeBoundingSphere(); const q = new THREE.Box3(); for (const m of yer) { s.copy(g.boundingSphere).applyMatrix4(m); q.expandByPoint(V.copy(s.center).addScalar(s.radius)); q.expandByPoint(V.copy(s.center).addScalar(-s.radius)); } return q.getBoundingSphere(new THREE.Sphere()); };
    const kur = (grup, golge) => grup.children.filter(m => !golge || m.castShadow || yansima).map(m => { const im = new THREE.InstancedMesh(m.geometry, m.material, this.n); im.name = m.name; im.count = 0; im.boundingSphere = kure(m.geometry); im.matrixAutoUpdate = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.castShadow = !!golge && m.castShadow; im.receiveShadow = true; if (golge) { im.layers.set(2); if (yansima) im.layers.enable(3); } else im.layers.set(1); sahne.add(im); return im; });
    this.k = [kur(yakin), kur(uzak), kur(uzak, true)]; this.kirli = true; HEPSI.push(this);
  }
  ac(i, v) { if (this.acik[i] !== +v) { this.acik[i] = +v; this.kirli = true; } }
  guncelle(kam) {
    let d = this.kirli; for (let i = 0; i < this.n; i++) { const u = this.p[i].distanceToSquared(kam), k = !this.acik[i] ? 3 : u < this.m2 ? 0 : u < this.g2 ? 1 : 2; if (k !== this.dz[i]) { this.dz[i] = k; d = true; } } if (!d) return; this.kirli = false;
    this.k.forEach((l, k) => { let c = 0; for (let i = 0; i < this.n; i++) if (k === 2 ? this.dz[i] < 3 : this.dz[i] === k) { for (const im of l) im.setMatrixAt(c, this.yer[i]); c++; } for (const im of l) { im.count = c; im.visible = c > 0; im.instanceMatrix.needsUpdate = true; } });
  }
}
