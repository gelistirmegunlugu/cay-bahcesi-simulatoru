// Çarpışan araba fiziği, yapay sürücüler, kıvılcımlar ve seans
import * as THREE from 'three';
import { PIST as P } from '../world/layout.js';
import { carpisanAraba } from '../world/carpisanModel.js';
import { A } from '../core/ayar.js';
import { Insan, rastgeleInsan } from '../world/insan.js';
import { rng, clamp, lerp } from '../core/geo.js';

const SEANS = 120;
// gövde: köşeleri RK yarıçaplı yuvarlatılmış dikdörtgen (1,24 x 2 m, tamponun dış hattı)
const HX = 0.34, HZ = 0.72, RK = 0.28, EN = HX + RK, KOSE = [[HX, HZ], [-HX, HZ], [HX, -HZ], [-HX, -HZ]];
const ATALET = 0.29, SEKME = 0.5, LASTIK = 0.3; // kütle başına eylemsizlik, lastik tamponun esnekliği ve sürtünmesi
const kutle = (c) => c.bos ? 0.8 : 1; // sürücüsüz araba daha hafif
const kis = (v, m) => clamp(v, -m, m);
const koseler = (c) => { const s = Math.sin(c.y), k = Math.cos(c.y); return KOSE.map(([x, z]) => [c.x + x * k + z * s, c.z - x * s + z * k]); };
// (x, z) noktasına c gövdesinin çekirdeğindeki en yakın nokta
const enYakinNokta = (c, x, z) => { const s = Math.sin(c.y), k = Math.cos(c.y), dx = x - c.x, dz = z - c.z, u = kis(dx * k - dz * s, HX), v = kis(dx * s + dz * k, HZ); return [c.x + u * k + v * s, c.z - u * s + v * k]; };
// boş arabalar girişe en uzak köşede ikişerli, bitişik durur; küçük numaralar dış sütunda
const parkYeri = (i) => ({ x: P.ix1 - EN - 0.04 - Math.floor((9 - i) / 2) * 1.3, z: P.iz1 - 1.02 - ((9 - i) % 2) * 2.1, y: Math.PI });
export class CarpisanAlan {
  constructor(sahne, kiv, ses, olay) {
    Object.assign(this, { sahne, kiv, ses, olay, surucu: 2, durum: 'mola', sure: 8, oyuncu: null, a: [], son: new Map() }); const r = rng(88);
    for (let i = 0; i < 10; i++) { const m = carpisanAraba(i), c = { i, m, ...parkYeri(i), vx: 0, vz: 0, w: 0, ws: 0, kay: 0, gaz: 0, don: 0, dx: 0, dz: 0, dvx: 0, dvz: 0, hedef: null, geri: 0, takil: 0, ruh: r(), ciz: 0 }; sahne.add(m);
      const k = new Insan(rastgeleInsan(r, ['erkek', 'cocuk', 'kadin', 'cocuk', 'erkek', 'cocuk'][i % 6])); k.grup.position.set(0, 0.44 - 0.85 * k.s, -0.38); k.sur(0, 0); m.add(k.grup); c.kisi = k; this.a.push(c); }
    this.dagit(); this.yerlestir(); this.motor = null;
  }
  koy(c, yer) { Object.assign(c, yer, { vx: 0, vz: 0, pvx: 0, pvz: 0, w: 0, ws: 0, kay: 0, gaz: 0, don: 0, geri: 0, takil: 0, hedef: null }); }
  // sürücü binince araba köşeden pistin açık yerine çıkar
  cikar(c) { for (let i = 0; i < 20; i++) { const x = P.cx + [0, -3, 3, -6, 6][i % 5], z = P.iz1 - 8 - Math.floor(i / 5) * 3.5; if (this.a.every(q => q === c || Math.hypot(q.x - x, q.z - z) > 2.2)) return this.koy(c, { x, z, y: Math.PI }); } }
  dagit() { let n = 0; for (const c of this.a) { c.npc = c !== this.oyuncu && n < this.surucu; if (c.npc) n++; const bos = !c.npc && c !== this.oyuncu; if (bos) this.koy(c, parkYeri(c.i)); else if (c.bos !== false) this.cikar(c); c.bos = bos; c.kisi.grup.visible = c.npc || c === this.oyuncu; c.kisi.k.bas.scale.setScalar(c === this.oyuncu ? 0.001 : c.kisi.cocuk ? 1.28 : 1); c.m.userData.isik(c.npc || c === this.oyuncu ? 1 : 0.0); } }
  yerlestir() { for (const c of this.a) { c.m.position.set(c.x, P.hZemin, c.z); c.m.rotation.y = c.y; } }
  surucuDegis() { this.surucu = [0, 2, 6, 9][([0, 2, 6, 9].indexOf(this.surucu) + 1) % 4]; this.dagit(); return this.surucu; }
  bin(c) { this.oyuncu = c; this.dagit(); this.basla(); }
  basla() { this.durum = 'surus'; this.sure = SEANS; this.zil(); }
  // seansın başında ve sonunda aynı zil çalar; önceki hâlâ çınlıyorsa kesilir, üst üste binmez
  zil() { if (this.zilSon && this.ses.c.currentTime < this.zilBit) this.zilSon.kes(); this.zilSon = this.ses.cal('zil', { pos: { x: P.x0 + 0.6, y: 2, z: P.girisZ + 3.4 }, hacim: 0.9, yakin: 10, sabit: true }); if (this.zilSon) this.zilBit = this.ses.c.currentTime + this.zilSon.sure; }
  // karşılıklı konuşma sürerken seans ne başlar ne biter, çalan zil susar
  konusma(v) { this.sohbet = v; if (v && this.zilSon && this.ses.c.currentTime < this.zilBit) { this.zilSon.kes(0.12); this.zilSon = null; } }
  in() { const { x, z, y } = this.oyuncu; this.oyuncu = null; this.dagit(); return { x, z, y }; } // inilen yer; araba köşesine döner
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
    for (const q of d ? [c, d] : [c]) { const [a, b, e] = this.uc(q); this.kiv.patlat(a, b, e, Math.round(16 + guc * 26), 0.8 + guc * 0.3, q.vx, q.vz); q.dvx += (Math.random() - 0.5) * guc * 2.4; q.dvz += (Math.random() - 0.5) * guc * 2.4; if (q.npc) q.kafa = guc; }
    const h = clamp(guc / 3.2, 0.12, 1), pos = { x, y: 0.6, z }; this.ses.cal('carpma', { pos, hacim: h, hiz: 1.12 - h * 0.22, yakin: 3 }); this.ses.cal('kivilcim', { pos: { x, y: 3, z }, hacim: 0.35 + h * 0.5, yakin: 2.6 }); if (guc > 1.5 && Math.random() < 0.3 && (c.npc || d?.npc)) this.ses.cal('ciglik', { pos, hacim: 0.4, yakin: 3 });
  }
  // tek temas: a'dan b'ye bakan (nx, nz) normali ve (px, pz) temas noktası; b yoksa duvar
  temas(a, b, nx, nz, px, pz, derin) {
    const ma = 1 / kutle(a), mb = b ? 1 / kutle(b) : 0, ia = ma / ATALET, ib = mb / ATALET, it = derin / (ma + mb);
    a.x -= nx * it * ma; a.z -= nz * it * ma; if (b) { b.x += nx * it * mb; b.z += nz * it * mb; }
    const ax = px - a.x, az = pz - a.z, bx = b ? px - b.x : 0, bz = b ? pz - b.z : 0;
    const gx = (b ? b.vx + b.w * bz : 0) - a.vx - a.w * az, gz = (b ? b.vz - b.w * bx : 0) - a.vz + a.w * ax, vn = gx * nx + gz * nz; if (vn >= 0) return;
    // vuruş kütle merkezinden ne kadar uzaksa itme o kadar dönmeye gider
    const kol = (x, z) => { const ca = az * x - ax * z, cb = bz * x - bx * z; return [ca, cb, ma + mb + ca * ca * ia + cb * cb * ib]; };
    const tx = -nz, tz = nx, [na, nb, nk] = kol(nx, nz), [ta, tb, tk] = kol(tx, tz), J = -(1 + (vn < -0.4 ? SEKME : 0)) * vn / nk, F = kis(-(gx * tx + gz * tz) / tk, LASTIK * J), ix = nx * J + tx * F, iz = nz * J + tz * F;
    a.vx -= ix * ma; a.vz -= iz * ma; this.savur(a, -(na * J + ta * F) * ia, ax, az); if (b) { b.vx += ix * mb; b.vz += iz * mb; this.savur(b, (nb * J + tb * F) * ib, bx, bz); }
    this.carp(a, -vn, px, pz, b);
  }
  // dönme darbesi tekerleği kaydırır; çekiş önde olduğundan arkadan yenen darbede araba daha uzun savrulur
  savur(c, dw, rx, rz) { c.w = kis(c.w + dw, 7); const arka = rx * Math.sin(c.y) + rz * Math.cos(c.y) < 0; if (Math.abs(dw) > 0.3) c.kay = Math.min(1, c.kay + Math.abs(dw) * (arka ? 0.5 : 0.2)); }
  adim(dt) {
    const akim = this.durum === 'surus', L = this.a, n = L.length;
    for (const c of L) {
      if (akim && c.npc) this.yapay(c, dt); else if (!akim || c !== this.oyuncu) { c.gaz = 0; c.don *= 0.9; }
      const s = Math.sin(c.y), k = Math.cos(c.y), on = c.vx * s + c.vz * k, yan = c.vx * k - c.vz * s, az = c.gaz > 0 ? 3.6 : 2.7, mx = c === this.oyuncu ? 4.3 : 3.5; let f = c.gaz * az * (1 - Math.min(1, Math.abs(on) / (mx * (c.gaz < 0 ? 0.6 : 1))) * (Math.sign(on) === Math.sign(c.gaz) ? 1 : -0.5)); f -= on * (c.gaz ? 0.12 : 0.8);
      // tekerlek ileri geri yuvarlanır, yana ve dönmeye karşı ancak tutunması kadar direnir; darbeden sonra (kay) tutunma azalır
      const tut = 1 - 0.85 * c.kay; let o2 = on + f * dt; if (!c.gaz) o2 -= kis(o2, 0.2 * dt); const y2 = yan - kis(yan * (1 - Math.exp(-dt * 4.2)), (c.bos ? 2.4 : 9) * tut * dt) - (c.bos ? kis(yan, 0.2 * dt) : 0); c.vx = s * o2 + k * y2; c.vz = k * o2 - s * y2;
      const wh = kis(c.don * (0.55 * Math.sign(c.gaz || 1) * Math.min(1, Math.abs(c.gaz)) + on * 0.62), 2.5); c.w += kis((wh - c.w) * (1 - Math.exp(-dt * 5 * tut)), (c.bos ? 6 : 9) * tut * dt); c.kay *= Math.exp(-dt * 0.9); c.y += c.w * dt; c.x += c.vx * dt; c.z += c.vz * dt;
    }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = L[i], b = L[j]; if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 4.4) continue; 
      // iç içe giren köşelerin derinliğe göre ortalaması: düz vuruş döndürmez, kaçık vuruş döndürür
      let nx = 0, nz = 0, px = 0, pz = 0, top = 0, derin = 0;
      const ekle = (x0, z0, x1, z1) => { let dx = x1 - x0, dz = z1 - z0, d = Math.hypot(dx, dz); const g = 2 * RK - d; if (g <= 0) return; if (d < 1e-4) { dx = b.x - a.x; dz = b.z - a.z; d = Math.hypot(dx, dz) || 1; } nx += dx / d * g; nz += dz / d * g; px += (x0 + x1) / 2 * g; pz += (z0 + z1) / 2 * g; top += g; derin = Math.max(derin, g); };
      for (const [x, z] of koseler(a)) ekle(x, z, ...enYakinNokta(b, x, z)); for (const [x, z] of koseler(b)) ekle(...enYakinNokta(a, x, z), x, z);
      const u = Math.hypot(nx, nz); if (u > 1e-9) this.temas(a, b, nx / u, nz / u, px / top, pz / top, derin);
    }
    for (const c of L) for (const [nx, nz, s] of [[-1, 0, -P.ix0], [1, 0, P.ix1], [0, -1, -P.iz0], [0, 1, P.iz1]]) {
      let px = 0, pz = 0, top = 0, derin = 0; for (const [x, z] of koseler(c)) { const g = x * nx + z * nz + RK - s; if (g <= 0) continue; px += (x + nx * RK) * g; pz += (z + nz * RK) * g; top += g; derin = Math.max(derin, g); }
      if (top) this.temas(c, null, nx, nz, px / top, pz / top, derin);
    }
  }
  guncelle(dt, t, giris, kam) {
    const uzak = Math.hypot(kam.x - P.cx, kam.z - P.cz) > 60; const o = this.oyuncu; if (o) { o.gaz = giris.ileri; o.don = giris.don; }
    this.sure -= dt; if (this.sohbet) this.sure = Math.max(this.sure, 5); if (this.sure <= 0) { if (this.durum === 'surus') { this.durum = 'mola'; this.sure = 14; this.zil(); this.olay.bitti?.(!!o); } else if (!o && this.surucu) this.basla(); else this.sure = 1; }
    if (uzak) return; const n = Math.max(1, Math.ceil(dt / 0.0085)); for (let i = 0; i < n; i++) this.adim(dt / n);
    let hiz = 0; for (const c of this.a) {
      c.m.userData.ayrinti(Math.hypot(kam.x - c.x, kam.z - c.z) < 10 * A.lod);
      const v = Math.hypot(c.vx, c.vz); hiz += c === o || c.bos ? 0 : v; c.ws += (c.w - c.ws) * (1 - Math.exp(-dt * 6)); c.m.position.set(c.x, P.hZemin, c.z); c.m.rotation.set(0, c.y, c.ws * 0.012);
      // direğin esnemesi
      const hx = -(c.vx - (c.pvx ?? 0)) / Math.max(dt, 0.004) * 0.006, hz = -(c.vz - (c.pvz ?? 0)) / Math.max(dt, 0.004) * 0.006; c.pvx = c.vx; c.pvz = c.vz; c.dvx += (clamp(hx, -0.2, 0.2) - c.dx) * 90 * dt - c.dvx * 6 * dt; c.dvz += (clamp(hz, -0.2, 0.2) - c.dz) * 90 * dt - c.dvz * 6 * dt; c.dx = clamp(c.dx + c.dvx * dt, -0.14, 0.14); c.dz = clamp(c.dz + c.dvz * dt, -0.14, 0.14);
      const k = Math.cos(c.y), s = Math.sin(c.y), lx = c.dx * k - c.dz * s, lz = c.dx * s + c.dz * k, d = c.m.userData.direk; d.position.set(0, 0.95, -0.76); d.rotation.set(lz / 2.1, 0, -lx / 2.1); c.m.userData.direksiyon.rotation.z = -c.don * 1.6; c.m.userData.fren(c.gaz < 0 ? 1 : 0.15);
      // tel sürtünmesi: ara ara küçük kıvılcım
      if (v > 0.5 && Math.random() < v * dt * 1.5) { const [a, b, e] = this.uc(c); this.kiv.patlat(a, b, e, 3 + Math.floor(Math.random() * 7), 0.45, c.vx, c.vz); if (Math.random() < 0.3) this.ses.cal('kivilcim', { pos: { x: a, y: b, z: e }, hacim: 0.14, hiz: 1.2, yakin: 1.6, menzil: 16 }); }
      if (c === o) c.kisi.k.bas.scale.setScalar(this.gor3 ? (c.kisi.cocuk ? 1.28 : 1) : 0.001); if (c.npc || c === o) { c.kafa = (c.kafa || 0) * Math.exp(-dt * 6); if (c.kisi.sur(t, c.don) !== false) { c.kisi.k.bas.rotation.x = c.kafa * 0.18; c.kisi.k.gogus.rotation.x += c.kafa * 0.08; } }
    }
    if (this.ses.c && !this.motor) { this.motor = this.ses.dongu('motor', { pos: { x: P.cx, y: 0.6, z: P.cz }, hacim: 0, yakin: 5 }); this.surt = this.ses.dongu('surtme', { pos: { x: P.cx, y: 3, z: P.cz }, hacim: 0, yakin: 4 }); this.kendi = this.ses.dongu('motor', { hacim: 0 }); this.kendiS = this.ses.dongu('surtme', { hacim: 0 }); }
    if (this.motor) { const g = Math.min(1, hiz / 12); this.motor.hacim(g * 0.6); this.motor.hiz(0.8 + g * 0.25); this.surt.hacim(g * 0.3); const v = o ? Math.hypot(o.vx, o.vz) : 0; this.kendi.hacim(o && this.durum === 'surus' ? 0.1 + v * 0.075 : 0); this.kendi.hiz(0.62 + v * 0.16); this.kendiS.hacim(o ? v * 0.045 : 0); this.kendiS.hiz(0.8 + v * 0.1); }
  }
}
