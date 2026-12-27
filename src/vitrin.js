// Geliştirme aracı: vitrin.html?m=masa&a=0.6&e=0.4&u=3&h=0.5
import * as THREE from 'three';
import { yaziTipleri } from './core/yazitipi.js';
import { malzemeKur, M } from './core/malzeme.js';
import { kademeSec } from './core/ayar.js';
import { Ortam } from './core/ortam.js';
import { Takim, rng } from './core/geo.js';
window.THREE = THREE; const { insanLod } = await import('./world/insan.js');
await yaziTipleri(); kademeSec('orta'); malzemeKur();
const o = new Ortam(document.body); o.vakit('ikindi', true); o.sahne.fog.density = 0;
const zemin = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-1.5708), new THREE.MeshStandardMaterial({ color: 0x9a968c, roughness: 0.9 })); zemin.receiveShadow = true; o.sahne.add(zemin);
let g = null; const hav = {
  async masa() { const m = await import('./world/masa.js'); m.servisMalzeme(); const G = new THREE.Group(); G.add(m.masaKur().kur()); for (const [x, z, r] of [[-0.76, -0.36, 1.57], [0.76, 0.36, -1.57]]) { const s = m.sandalyeKur().kur(); s.position.set(x, 0, z); s.rotation.y = r; G.add(s); } const T = new Takim(), e = (n, ...a) => T.ekle(M[n], ...a), r = rng(3); m.sekerlik(e, 0, m.MASA_Y, 0.13, r); m.cayServis(e, -0.25, m.MASA_Y, -0.3, 1, r); m.cayServis(e, 0.25, m.MASA_Y, 0.3, 1, r); G.add(T.kur()); return G; },
  async araba(p) { const m = await import('./world/carpisanModel.js'); const G = new THREE.Group(), i = +(p.get('i') || 0), a = m.carpisanAraba(i); a.userData.isik(1); a.userData.fren(1); G.add(a); if (p.get('s')) { const { Insan, rastgeleInsan } = await import('./world/insan.js'); const k = new Insan(rastgeleInsan(rng(5), p.get('s'))); k.sur(0, +(p.get('d') || 0)); k.grup.position.set(0, 0.44 - 0.85 * k.s, -0.38); G.add(k.grup); } return G; },
  async insan() { const { Insan, rastgeleInsan } = await import('./world/insan.js'), G = new THREE.Group(), r = rng(12); ['erkek', 'kadin', 'cocuk', 'erkek', 'kadin', 'cocuk'].forEach((t, i) => { const k = new Insan(rastgeleInsan(r, t)); k.grup.position.x = (i - 2.5) * 0.8; if (i % 3 === 0) k.dur(1); else k.yuru(i, 1); G.add(k.grup); }); return G; },
  async yuz() { const { Insan, rastgeleInsan } = await import('./world/insan.js'), G = new THREE.Group(), r = rng(31); ['erkek', 'kadin', 'cocuk', 'erkek', 'kadin', 'erkek', 'kadin', 'cocuk'].forEach((t, i) => { const k = new Insan({ ...rastgeleInsan(r, t), tohum: i + 4 }); k.dur(0); k.k.bas.rotation.y = 0; k.grup.position.set((i - 3.5) * 0.5, 1.6 * (1 - k.s), 0); G.add(k.grup); }); return G; },
  async mini(p) { const m = await import('./world/miniArac.js'), G = new THREE.Group(), t = p.get('t'); for (const [i, f] of [m.miniAtv, m.akuluAraba].entries()) { if (t && +t !== i) continue; const a = f(), u = a.userData; a.position.x = t ? 0 : i * 1.6 - 0.8; u.don(+(p.get('d') || 0)); u.far(+(p.get('l') || 0)); if (p.get('s')) { const { Insan, rastgeleInsan } = await import('./world/insan.js'), b = p.get('s') !== 'cocuk', k = new Insan({ ...rastgeleInsan(rng(5), p.get('s')), boy: b ? 1 : +(p.get('b') || 0.7) }); k.bin(0, b ? u.buyuk : u.poz, +(p.get('d') || 0)); k.grup.position.set(0, u.otur.y - 0.85 * k.s, u.otur.z - (b ? 0.06 : 0)); a.add(k.grup); } G.add(a); } return G; },
  async tofas() { const { araba } = await import('./world/arabalar.js'), G = new THREE.Group(), a = araba({ tip: 'kus', renk: '#eeeae0', yazi: 'Babam Sağolsun' }), b = araba({ tip: 'toros', renk: '#7a1c22', bagaj: true }); a.position.x = -1.6; b.position.x = 1.6; G.add(a, b); return G; },
  async poligon() { const m = await import('./world/yapilar.js'), P = (await import('./world/layout.js')).POLIGON, G = new THREE.Group(); m.poligonKur(G, []); G.position.set(-(P.x0 + P.x1) / 2, 0, -(P.z0 + P.z1) / 2); return G; },
  async semaver() { const m = await import('./world/yapilar.js'), Y = await import('./world/layout.js'), G = new THREE.Group(); m.semaverKur(G, []); G.position.set(-Y.SEMAVER.x, 0, -Y.SEMAVER.z); return G; },
  async tufek() { const m = await import('./world/yapilar.js'), G = m.tufekTakimi().kur(); G.position.y = 0.5; return G; },
};
window.goster = async (q) => { const p = new URLSearchParams(q); if (g) o.sahne.remove(g); g = await hav[p.get('m')](p); o.sahne.add(g); if (p.get('v')) o.vakit(p.get('v'), true); window.bak(+(p.get('a') || 0.6), +(p.get('e') || 0.35), +(p.get('u') || 3), +(p.get('h') || 0.5), +(p.get('f') || 38), +(p.get('x') || 0), +(p.get('z') || 0)); return 'ok'; };
window.bak = (a, e, u, h, f = 38, x = 0, z = 0) => { o.kam.fov = f; o.boyut(); o.kam.position.set(x + Math.sin(a) * Math.cos(e) * u, h + Math.sin(e) * u, z + Math.cos(a) * Math.cos(e) * u); o.kam.lookAt(x, h, z); insanLod(o.kam.position); o.guncelle(0.016, new THREE.Vector3(x, 0, z)); o.ciz(); return 'ok'; };
await window.goster(location.search.slice(1) || 'm=masa'); window.hazir = 1; setInterval(() => { o.guncelle(0.016, new THREE.Vector3()); o.ciz(); }, 200);
