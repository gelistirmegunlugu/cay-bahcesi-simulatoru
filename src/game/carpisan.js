// Çarpışan araba fiziği, yapay sürücüler, kıvılcımlar ve seans
import * as THREE from 'three';
import { PIST as P } from '../world/layout.js';
import { carpisanAraba } from '../world/carpisanModel.js';
import { Insan, rastgeleInsan } from '../world/insan.js';
import { rng, clamp, lerp } from '../core/geo.js';

const RC = 0.6, OF = [0.4, -0.36], AT = 0.34, SEANS = 120;
export class CarpisanAlan {
  constructor(sahne, kiv, ses, olay) {
    Object.assign(this, { sahne, kiv, ses, olay, surucu: 6, durum: 'mola', sure: 8, oyuncu: null, a: [], son: new Map() }); const r = rng(88);
    for (let i = 0; i < 10; i++) { const m = carpisanAraba(i), c = { i, m, x: P.cx + (i % 5 - 2) * 1.95, z: P.iz1 - 1.35 - Math.floor(i / 5) * 2.6, y: Math.PI, vx: 0, vz: 0, w: 0, gaz: 0, don: 0, dx: 0, dz: 0, dvx: 0, dvz: 0, hedef: null, geri: 0, takil: 0, ruh: r(), ciz: 0 }; c.ev = { x: c.x, z: c.z, y: c.y }; sahne.add(m);
      const k = new Insan(rastgeleInsan(r, ['erkek', 'cocuk', 'kadin', 'cocuk', 'erkek', 'cocuk'][i % 6])); k.grup.position.set(0, 0.44 - 0.85 * k.s, -0.38); k.sur(0, 0); m.add(k.grup); c.kisi = k; this.a.push(c); }
    this.yerlestir(); this.dagit(); this.motor = null;
  }
  dagit() { let n = 0; for (const c of this.a) { c.npc = c !== this.oyuncu && n < this.surucu; if (c.npc) n++; c.kisi.grup.visible = c.npc || c === this.oyuncu; c.kisi.k.bas.scale.setScalar(c === this.oyuncu ? 0.001 : c.kisi.cocuk ? 1.28 : 1); c.m.userData.isik(c.npc || c === this.oyuncu ? 1 : 0.0); } }
  yerlestir() { for (const c of this.a) { c.m.position.set(c.x, P.hZemin, c.z); c.m.rotation.y = c.y; } }
  surucuDegis() { this.surucu = [0, 3, 6, 9][([0, 3, 6, 9].indexOf(this.surucu) + 1) % 4]; this.dagit(); return this.surucu; }
  bin(c) { this.oyuncu = c; this.dagit(); this.basla(); }
  basla() { this.durum = 'surus'; this.sure = SEANS; this.ses.cal('zil', { pos: { x: P.x0 + 0.6, y: 2, z: P.girisZ + 3.4 }, hacim: 0.9, yakin: 6 }); }
  in() { const c = this.oyuncu; this.oyuncu = null; this.dagit(); return c; }
  enYakin(x, z) { let b = null, m = 1.9; for (const c of this.a) if (!c.npc) { const d = Math.hypot(c.x - x, c.z - z); if (d < m) { m = d; b = c; } } return b; }
  uc(c) { const s = Math.sin(c.y), k = Math.cos(c.y); return [c.x - s * 0.76 + c.dx, P.hZemin + 3.04, c.z - k * 0.76 + c.dz]; }
  yapay(c, dt) {
    if (c.geri > 0) { c.geri -= dt; c.gaz = -0.8; c.don = c.gd; return; }
    if (!c.hedef || (c.hs -= dt) < 0) { c.hs = 2 + Math.random() * 4; if (Math.random() < 0.45 + c.ruh * 0.4) { const l = this.a.filter(q => q !== c && (q.npc || q === this.oyuncu)); c.hedef = l[Math.floor(Math.random() * l.length)] || null; } if (!c.hedef || Math.random() < 0.3) c.hedef = { x: lerp(P.ix0 + 1.5, P.ix1 - 1.5, Math.random()), z: lerp(P.iz0 + 1.5, P.iz1 - 5.5, Math.random()) }; }
    let a = Math.atan2(c.hedef.x - c.x, c.hedef.z - c.z) - c.y; a = Math.atan2(Math.sin(a), Math.cos(a)); c.don = clamp(a * 1.7 + Math.sin(performance.now() / 900 + c.i * 2) * 0.12, -1, 1); c.gaz = Math.abs(a) > 1.9 ? 0.45 : 0.72 + c.ruh * 0.28; if (Math.hypot(c.hedef.x - c.x, c.hedef.z - c.z) < 1.1) c.hedef = null;
    if (Math.hypot(c.vx, c.vz) < 0.35) c.takil += dt; else c.takil = 0; if (c.takil > 0.55) { c.takil = 0; c.geri = 0.6 + Math.random() * 0.7; c.gd = Math.random() < 0.5 ? -1 : 1; }
  }
  carp(c, guc, x, z, d) { // çarpma: iki direkten de bol kıvılcım
    const k = c.i * 20 + (d ? d.i : 19), t = performance.now(); if (t - (this.son.get(k) || 0) < 170 || guc < 0.35) return; this.son.set(k, t);
    for (const q of d ? [c, d] : [c]) { const [a, b, e] = this.uc(q); this.kiv.patlat(a, b, e, Math.round(16 + guc * 26), 0.8 + guc * 0.3, q.vx, q.vz); q.dvx += (Math.random() - 0.5) * guc * 2.4; q.dvz += (Math.random() - 0.5) * guc * 2.4; q.sek = Math.min(0.05, guc * 0.02); if (q.npc) q.kafa = guc; }
    const h = clamp(guc / 3.2, 0.12, 1), pos = { x, y: 0.6, z }; this.ses.cal('carpma', { pos, hacim: h, hiz: 1.12 - h * 0.22, yakin: 3 }); this.ses.cal('kivilcim', { pos: { x, y: 3, z }, hacim: 0.35 + h * 0.5, yakin: 2.6 }); if (guc > 1.5 && Math.random() < 0.3 && (c.npc || d?.npc)) this.ses.cal('ciglik', { pos, hacim: 0.4, yakin: 3 });
    if (c === this.oyuncu || d === this.oyuncu) this.olay.carpti?.(guc);
  }
  adim(dt) {
    const akim = this.durum === 'surus';
    for (const c of this.a) {
      if (akim && c.npc) this.yapay(c, dt); else if (!akim || c !== this.oyuncu) { c.gaz = 0; c.don *= 0.9; }
      const s = Math.sin(c.y), k = Math.cos(c.y), on = c.vx * s + c.vz * k, yan = c.vx * k - c.vz * s, az = c.gaz > 0 ? 3.6 : 2.7, mx = c === this.oyuncu ? 4.3 : 3.5; let f = c.gaz * az * (1 - Math.min(1, Math.abs(on) / (mx * (c.gaz < 0 ? 0.6 : 1))) * (Math.sign(on) === Math.sign(c.gaz) ? 1 : -0.5)); f -= on * (c.gaz ? 0.12 : 1.0);
      const y2 = yan * Math.exp(-dt * 4.2), o2 = on + f * dt; c.vx = s * o2 + k * y2; c.vz = k * o2 - s * y2; const wh = c.don * (0.55 * Math.sign(c.gaz || 1) * Math.min(1, Math.abs(c.gaz)) + on * 0.62); c.w += (clamp(wh, -2.5, 2.5) - c.w) * (1 - Math.exp(-dt * 5)); c.y += c.w * dt; c.x += c.vx * dt; c.z += c.vz * dt;
    }
    const L = this.a, n = L.length; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = L[i], b = L[j]; if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 4.4) continue; for (const oa of OF) for (const ob of OF) { const ax = Math.sin(a.y) * oa, az = Math.cos(a.y) * oa, bx = Math.sin(b.y) * ob, bz = Math.cos(b.y) * ob; let nx = b.x + bx - a.x - ax, nz = b.z + bz - a.z - az; const d = Math.hypot(nx, nz) || 0.01; if (d >= RC * 2) continue; nx /= d; nz /= d; const p = (RC * 2 - d) * 0.5; a.x -= nx * p; a.z -= nz * p; b.x += nx * p; b.z += nz * p; const rax = ax + nx * RC, raz = az + nz * RC, rbx = bx - nx * RC, rbz = bz - nz * RC, vn = (b.vx + b.w * rbz - a.vx - a.w * raz) * nx + (b.vz - b.w * rbx - a.vz + a.w * rax) * nz; if (vn >= 0) continue; const ca = raz * nx - rax * nz, cb = rbz * nx - rbx * nz, J = -1.42 * vn / (2 + (ca * ca + cb * cb) / AT); a.vx -= nx * J; a.vz -= nz * J; b.vx += nx * J; b.vz += nz * J; a.w -= ca * J / AT * 0.75; b.w += cb * J / AT * 0.75; this.carp(a, -vn, (a.x + b.x) / 2, (a.z + b.z) / 2, b); } }
    for (const c of L) for (const o of OF) for (const [nx, nz, s] of [[1, 0, P.ix0], [-1, 0, -P.ix1], [0, 1, P.iz0], [0, -1, -P.iz1]]) { const rx = Math.sin(c.y) * o, rz = Math.cos(c.y) * o, d = (c.x + rx) * nx + (c.z + rz) * nz - s - RC; if (d >= 0) continue; c.x -= nx * d; c.z -= nz * d; const cx = rx - nx * RC, cz = rz - nz * RC, vn = (c.vx + c.w * cz) * nx + (c.vz - c.w * cx) * nz; if (vn >= 0) continue; const q = cz * nx - cx * nz, J = -1.45 * vn / (1 + q * q / AT); c.vx += nx * J; c.vz += nz * J; c.w += q * J / AT * 0.7; this.carp(c, -vn, c.x + cx, c.z + cz, null); }
  }
  guncelle(dt, t, giris, kam) {
    const uzak = Math.hypot(kam.x - P.cx, kam.z - P.cz) > 60; const o = this.oyuncu; if (o) { o.gaz = giris.ileri; o.don = giris.don; }
    this.sure -= dt; if (this.sure <= 0) { if (this.durum === 'surus') { this.durum = 'mola'; this.sure = 14; this.ses.cal('duduk', { pos: { x: P.cx, y: 2.8, z: P.cz }, hacim: 0.7, yakin: 7 }); this.olay.bitti?.(!!o); } else if (!o && this.surucu) this.basla(); else this.sure = 1; }
    if (uzak) return; const n = Math.max(1, Math.ceil(dt / 0.0085)); for (let i = 0; i < n; i++) this.adim(dt / n);
    let hiz = 0; for (const c of this.a) {
      const v = Math.hypot(c.vx, c.vz); hiz += c === o ? 0 : v; c.sek = (c.sek || 0) * Math.exp(-dt * 9); c.m.position.set(c.x, P.hZemin + c.sek * Math.abs(Math.sin(t * 38)), c.z); c.m.rotation.set(-c.sek * 0.6, c.y, c.w * 0.012);
      // direğin esnemesi
      const hx = -(c.vx - (c.pvx ?? 0)) / Math.max(dt, 0.004) * 0.006, hz = -(c.vz - (c.pvz ?? 0)) / Math.max(dt, 0.004) * 0.006; c.pvx = c.vx; c.pvz = c.vz; c.dvx += (clamp(hx, -0.2, 0.2) - c.dx) * 90 * dt - c.dvx * 6 * dt; c.dvz += (clamp(hz, -0.2, 0.2) - c.dz) * 90 * dt - c.dvz * 6 * dt; c.dx = clamp(c.dx + c.dvx * dt, -0.14, 0.14); c.dz = clamp(c.dz + c.dvz * dt, -0.14, 0.14);
      const k = Math.cos(c.y), s = Math.sin(c.y), lx = c.dx * k - c.dz * s, lz = c.dx * s + c.dz * k, d = c.m.userData.direk; d.position.set(0, 0.95, -0.76); d.rotation.set(lz / 2.1, 0, -lx / 2.1); d.children.forEach(q => q.position.set(0, -0.95, 0.76)); c.m.userData.direksiyon.rotation.z = -c.don * 1.6; c.m.userData.fren(c.gaz < 0 ? 1 : 0.15);
      // tel sürtünmesi: ara ara küçük kıvılcım
      if (v > 0.5 && Math.random() < v * dt * 1.5) { const [a, b, e] = this.uc(c); this.kiv.patlat(a, b, e, 3 + Math.floor(Math.random() * 7), 0.45, c.vx, c.vz); if (Math.random() < 0.3) this.ses.cal('kivilcim', { pos: { x: a, y: b, z: e }, hacim: 0.14, hiz: 1.2, yakin: 1.6, menzil: 16 }); }
      if (c === o) c.kisi.k.bas.scale.setScalar(this.gor3 ? (c.kisi.cocuk ? 1.28 : 1) : 0.001); if (c.npc || c === o) { c.kisi.sur(t, c.don); c.kafa = (c.kafa || 0) * Math.exp(-dt * 6); c.kisi.k.bas.rotation.x = c.kafa * 0.18; c.kisi.k.gogus.rotation.x += c.kafa * 0.08; }
    }
    if (this.ses.c && !this.motor) { this.motor = this.ses.dongu('motor', { pos: { x: P.cx, y: 0.6, z: P.cz }, hacim: 0, yakin: 5 }); this.surt = this.ses.dongu('surtme', { pos: { x: P.cx, y: 3, z: P.cz }, hacim: 0, yakin: 4 }); this.kendi = this.ses.dongu('motor', { hacim: 0 }); this.kendiS = this.ses.dongu('surtme', { hacim: 0 }); }
    if (this.motor) { const g = Math.min(1, hiz / 12); this.motor.hacim(g * 0.6); this.motor.hiz(0.8 + g * 0.25); this.surt.hacim(g * 0.3); const v = o ? Math.hypot(o.vx, o.vz) : 0; this.kendi.hacim(o && this.durum === 'surus' ? 0.1 + v * 0.075 : 0); this.kendi.hiz(0.62 + v * 0.16); this.kendiS.hacim(o ? v * 0.045 : 0); this.kendiS.hiz(0.8 + v * 0.1); }
  }
}
