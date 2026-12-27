// Mini ATV ve akülü araba durağı: görevli çocukları sırayla bindirir, patikada tur attırır; oyuncu da kiralayıp sürebilir
import * as THREE from 'three';
import * as Y from '../world/layout.js';
import { miniAtv, akuluAraba } from '../world/miniArac.js';
import { Insan, rastgeleInsan } from '../world/insan.js';
import { tabela } from '../core/dokular.js';
import { M } from '../core/malzeme.js';
import { Takim, kalas, kutu, torna, rng, clamp, lerp, smooth } from '../core/geo.js';

const D = Y.MINI, PZ = D.parkZ, KUZEY = Math.PI, ARKA = -15.7, SERIT = 0.62, DINGIL = 0.78;
const aciFark = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Duraktan çıkıp patikanın sağ şeridinden gidip gelen, parkeden dolanıp durağa dönen kapalı tur
function turKur(px) {
  const N = Y.patikaNoktalar, sira = (x) => N.findIndex(p => p.x >= x), p = [[px, PZ], [px, PZ - 0.55], [px + 0.4, PZ - 1.15]];
  const tn = (i) => { const a = N[Math.max(0, i - 1)], b = N[Math.min(N.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.z - a.z); return [(b.x - a.x) / L, (b.z - a.z) / L]; };
  const nokta = (i, yan, ileri = 0) => { const [x, z] = tn(i); return [N[i].x - z * yan + x * ileri, N[i].z + x * yan + z * ileri]; };
  const iD = sira(15), iB = sira(-23.2);
  for (let i = sira(px + 1.7); i <= iD; i += 3) p.push(nokta(i, SERIT)); for (const a of [0.8, 1.57, 2.34]) p.push(nokta(iD, Math.cos(a) * SERIT, 0.55 + Math.sin(a) * SERIT));
  for (let i = iD; i >= iB; i -= 3) p.push(nokta(i, -SERIT)); for (const a of [0.8, 1.57, 2.34]) p.push(nokta(iB, -Math.cos(a) * SERIT, -0.55 - Math.sin(a) * SERIT));
  for (let i = iB; N[i].x < -14.2; i += 3) p.push(nokta(i, SERIT));
  p.push([-12.95, -18.3], [-12.3, -17.3], [-12.05, -16.1], [-11.65, -15.0], [-10.8, -14.3], [px - 1.15, -14.1], [px - 0.35, -14.5], [px, -15.4], [px, -16.1], [px, PZ]);
  const c = new THREE.CatmullRomCurve3(p.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'); c.arcLengthDivisions = 1200; return { c, L: c.getLength() };
}
function durakKur(sahne, carp) {
  const T = new Takim(), e = (m, ...a) => T.ekle(M[m], ...a), z = D.z1 - 0.1, x0 = D.x0 + 0.05, x1 = D.x1 - 0.05, or = (x0 + x1) / 2;
  for (const x of [x0, x1]) { e('kereste', kalas(0.13, 2.95, 0.13), [x, 1.475, z]); e('beton', kutu(0.3, 0.2, 0.3), [x, 0.08, z]); carp.push({ x, z, r: 0.16 }); }
  e('kereste', kalas(x1 - x0 + 0.3, 0.1, 0.1), [or, 2.95, z]); e('kereste', kalas(x1 - x0, 0.07, 0.07), [or, 2.2, z]); e('kereste', kalas(4.7, 0.7, 0.05), [or, 2.575, z]);
  // park çizgileri ve duba
  for (const px of D.park) for (const s of [-1, 1]) e('boya', kutu(0.05, 0.004, 1.35), [px + s * 0.52, 0.006, PZ], undefined, 1, 0xf2ead2);
  for (const [x, q] of [[D.x0 + 0.3, -17.55], [-10.35, -16.4]]) { e('plastik', kutu(0.3, 0.025, 0.3), [x, 0.015, q], undefined, 1, 0xe85a14); for (const [a, b, r0, r1, k] of [[0.025, 0.2, 0.115, 0.083, 0xe85a14], [0.2, 0.31, 0.083, 0.062, 0xf5f2ea], [0.31, 0.5, 0.062, 0.026, 0xe85a14]]) e('plastik', torna([[0, a], [r0, a], [r1, b], [0, b]], 24), [x, 0, q], undefined, 1, k); carp.push({ x, z: q, r: 0.13 }); }
  sahne.add(T.kur());
  const t = tabela(1500, 210, 'Mini ATV · Akülü Araba', { zemin: '#7a1f1f' }), m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.14 });
  for (const s of [1, -1]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(4.55, 0.637), m); l.position.set(or, 2.575, z + s * 0.032); l.rotation.y = s > 0 ? 0 : Math.PI; sahne.add(l); }
}

export class MiniSurus {
  constructor(sahne, ses, duman, carp, olay) {
    Object.assign(this, { sahne, ses, duman, olay, gece: 0, oyuncu: null, is: null, gor3: false }); const r = this.r = rng(515); durakKur(sahne, carp);
    this.a = [['Mini ATV', "Mini ATV'ye", "Mini ATV'yi", miniAtv(), 2.3, 6.2, 3.4], ['Akülü araba', 'Akülü arabaya', 'Akülü arabayı', akuluAraba(), 1.75, 4.2, 2.3]].map(([ad, adE, adI, m, tur, vmax, ivme], i) => { const px = D.park[i]; m.traverse(o => { o.castShadow = o.receiveShadow = true; }); sahne.add(m); return { i, ad, adE, adI, m, tur, vmax, ivme, px, yol: turKur(px), x: px, z: PZ, y: KUZEY, v: 0, s: 0, don: 0, yat: 0, sek: 0, durum: 'park', bekle: i ? 13 : 5, cocuk: null, ayrildi: false, takil: 0, gec: 0, kor: 0 }; });
    const kur = (o, x, z, ry) => { const k = new Insan(o); sahne.add(k.grup); return { k, x, z, ry, yol: [], hiz: 1.15, yuruyor: false }; };
    this.gorevli = kur({ ...rastgeleInsan(r, 'erkek'), ust: 0xe07818, alt: 0x2e3a52, sapka: 0xc91a16, biyik: true, uzunKol: false, ortu: 0, boy: 1.01, tohum: 5 }, ...D.gorevli, KUZEY);
    this.sira = D.sira.map(([x, z], i) => { const c = kur({ ...rastgeleInsan(r, 'cocuk'), boy: 0.64 + i * 0.035, tohum: 11 + i * 3 }, x, z, -2.2); c.yer = [x, z]; c.hiz = 1.0; return c; });
    this.kendi = new Insan({ ...rastgeleInsan(r, 'erkek'), ust: 0x35424f, sapka: 0, uzunKol: true, boy: 1 }); this.kendi.grup.visible = false;
    this.isik = new THREE.SpotLight(0xffe2b0, 0, 15, 0.6, 0.65, 1.4); sahne.add(this.isik, this.isik.target);
  }
  // ---- oyuncu
  enYakin(x, z) { return this.a.filter(a => a.durum === 'park').map(a => [Math.hypot(a.x - x, a.z - z), a]).sort((p, q) => p[0] - q[0])[0]?.[1]; }
  disarida() { return this.a.filter(a => a.durum !== 'park' && !a.ayrildi); }
  bin(a) { this.oyuncu = a; a.durum = 'oyuncu'; a.ayrildi = false; a.v = a.don = 0; this.otur(a, this.kendi, true); this.kendi.grup.visible = true; }
  in() { // durağa geri bırakır
    const a = this.oyuncu; this.oyuncu = null; this.kendi.grup.visible = false; a.m.remove(this.kendi.grup); Object.assign(a, { x: a.px, z: PZ, y: KUZEY, v: 0, don: 0, yat: 0, durum: 'park', bekle: 12 }); this.ciz(a); return { x: a.px, z: ARKA + 0.55 };
  }
  otur(a, k, buyuk) { const o = a.m.userData.otur; a.m.add(k.grup); k.grup.position.set(0, o.y - 0.85 * k.s, o.z - (buyuk ? 0.06 : 0)); k.grup.rotation.set(0, 0, 0); }
  // yayaların çarptığı daireler
  daireler(haric) { const l = []; for (const a of this.a) if (a !== haric) { const s = Math.sin(a.y), k = Math.cos(a.y); l.push({ x: a.x + s * 0.3, z: a.z + k * 0.3, r: 0.37 }, { x: a.x - s * 0.3, z: a.z - k * 0.3, r: 0.37 }); } l.push({ x: this.gorevli.x, z: this.gorevli.z, r: 0.2 }); return l; }
  cocukDaire() { return this.sira.filter(c => !c.bindi).map(c => ({ x: c.x, z: c.z, r: 0.2 })); }
  hareketli(x, z) { let b = null, m = 2.6; for (const a of this.a) if (Math.abs(a.v) > 0.15) { const d = Math.hypot(a.x - x, a.z - z); if (d < m) { m = d; b = a; } } return b; }

  // ---- yürüyen kişiler
  yurut(w, dt, t, bakis) {
    w.yuruyor = false; let kal = w.hiz * dt;
    while (w.yol.length && kal > 0) { const [x, z] = w.yol[0], dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz); w.yuruyor = true; if (d > 1e-3) w.hy = Math.atan2(dx, dz); if (d <= kal) { w.x = x; w.z = z; kal -= d; w.yol.shift(); } else { w.x += dx / d * kal; w.z += dz / d * kal; kal = 0; } }
    const h = w.yuruyor ? w.hy : bakis; if (h !== undefined) w.ry += aciFark(h - w.ry) * Math.min(1, dt * 7);
    w.k.grup.position.set(w.x, 0, w.z); w.k.grup.rotation.set(0, w.ry, 0); if (w.yuruyor) w.k.yuru(t, 1 / Math.sqrt(w.k.s)); return !w.yuruyor;
  }
  yan(a) { return a.px + (a.i ? 0.66 : 0.78); }            // binilen taraf
  yardimYeri(a) { return [this.yan(a) + 0.08, PZ - 0.68]; }
  gorevliGit(a) { const [x, z] = this.yardimYeri(a); this.gorevli.yol = a.i ? [[x + 0.2, PZ - 0.2], [x, z]] : [[-6.1, -17.3], [-6.5, -17.95], [-7.4, -17.95], [x, z]]; }
  gorevliDon(a) { this.gorevli.yol = a.i ? [[-6.0, -16.9], [...D.gorevli]] : [[-7.4, -17.95], [-6.5, -17.95], [-6.1, -17.3], [...D.gorevli]]; }
  // çocuğu yerden oturağa (w: 0 yerde, 1 oturuyor) taşı
  tasi(a, c, w, t) {
    const u = a.m.userData, o = u.otur, k = c.k, s = k.s, sx = this.yan(a), q = smooth(0.12, 0.88, w), oz = PZ - o.z, oy = o.y - 0.85 * s, kavis = Math.sin(Math.PI * smooth(0.05, 0.95, w)) * 0.3;
    c.x = lerp(sx, a.px, q); c.z = lerp(PZ, oz, q); k.grup.position.set(c.x, lerp(0, oy, q) + kavis, c.z); c.ry = lerp(-Math.PI / 2, -Math.PI, q); k.grup.rotation.set(0, c.ry, 0); k.karis(() => k.dur(t), () => k.bin(t, u.poz, 0), smooth(0.3, 0.85, w));
    // görevlinin elleri çocuğun koltuk altında
    const g = this.gorevli, dx = c.x - g.x, dz = c.z - g.z; g.ry += aciFark(Math.atan2(dx, dz) - g.ry) * 0.2; g.k.grup.rotation.y = g.ry; g.k.dur(t); const tut = smooth(0.02, 0.12, w) * (1 - smooth(0.9, 1, w)); if (tut > 0.02) { const S = Math.sin(g.ry), C = Math.cos(g.ry), f = dx * S + dz * C - 0.06, y = k.grup.position.y + 1.2 * s; for (const [L, n] of [['L', 1], ['R', -1]]) g.k.uzan(L, n * 0.13, lerp(0.9, y, tut), lerp(0.1, f, tut)); }
  }
  isGun(dt, t) {
    const i = this.is, g = this.gorevli; if (!i) return false; const { a, c } = i; i.t += dt;
    if (i.asama === 0) { const p = this.yurut(g, dt, t, Math.atan2(this.yan(a) - g.x, PZ - g.z)), q = i.tip === 'in' || this.yurut(c, dt, t, -Math.PI / 2); if (!g.yuruyor) g.k.dur(t); if (i.tip === 'bin' && !c.yuruyor) c.k.dur(t); if (p && q) { i.asama = 1; i.t = 0; if (i.tip === 'in') { this.sahne.add(c.k.grup); a.cocuk = null; } } }
    else if (i.asama === 1) { const w = clamp(i.t / 2.1); this.tasi(a, c, i.tip === 'bin' ? w : 1 - w, t); if (w >= 1) { i.asama = 2; i.t = 0; if (i.tip === 'bin') { a.cocuk = c; this.otur(a, c.k); this.gorevliDon(a); } else { c.bindi = false; c.yol = [[this.yan(a), ARKA], [-5.6, ARKA], [...c.yer]]; this.gorevliDon(a); this.is = null; a.durum = 'park'; a.bekle = 11 + this.r() * 9; } } }
    else { if (this.yurut(g, dt, t, KUZEY)) { g.k.dur(t); const w = Math.sin(Math.min(1, i.t2 = (i.t2 || 0) + dt) * Math.PI); g.k.k.kolR.rotation.set(-0.2, 0, -2.5 * w + Math.sin(t * 9) * 0.25 * w); if (i.t2 >= 1) { a.durum = 'tur'; a.s = 0; a.takil = 0; this.is = null; this.olay.bindi?.(a); this.ses.cal('duduk', { pos: { x: g.x, y: 1.5, z: g.z }, hacim: 0.14, hiz: 2.6, yakin: 2, menzil: 25 }); } } }
    return true;
  }
  // ---- araç hareketi
  onumde(a, l) { const s = Math.sin(a.y), k = Math.cos(a.y), ufuk = 1.0 + Math.abs(a.v) * 0.75; for (const q of l) { const dx = q.x - a.x, dz = q.z - a.z, f = dx * s + dz * k, y = dx * k - dz * s; if (f > 0.1 && f < ufuk + q.r && Math.abs(y) < 0.38 + q.r) return q; } return null; }
  turGun(a, dt, yaya, ailem) {
    const o = this.a[1 - a.i], c = a.yol.c, kal = a.yol.L - a.s; let hed = a.tur * smooth(-0.35, 1.1, kal);
    const kiv = Math.abs(a.don); hed *= 1 - 0.45 * smooth(0.25, 1, kiv); if (this.onumde(a, ailem)) hed = Math.min(hed, 0.7);
    if (a.gec > 0) a.gec -= dt; else if (o.durum !== 'park' && this.onumde(a, [{ x: o.x, z: o.z, r: 0.45 }])) { hed = 0; if (Math.abs(a.v) < 0.05 && (a.takil += dt) > 2 + a.i * 2) { a.takil = 0; a.gec = 3; } } else a.takil = 0;
    const y = yaya && this.onumde(a, [yaya]); if (y) { hed = 0; if ((a.kor -= dt) < 0) { a.kor = 3.5; this.ses.cal('korna', { pos: { x: a.x, y: 0.6, z: a.z }, hacim: 0.35, hiz: 1.7, yakin: 2 }); this.olay.cekil?.(a); } } else a.kor = Math.min(a.kor, 0.6);
    a.fren = hed < a.v - 0.3; a.v += clamp(hed - a.v, -5 * dt, 1.5 * dt); a.s = Math.min(a.yol.L, a.s + a.v * dt); const u = a.s / a.yol.L, p = c.getPointAt(u), g = c.getTangentAt(clamp(u, 0.0005, 0.9995)), y0 = a.y; a.x = p.x; a.z = p.z; a.y = Math.atan2(g.x, g.z);
    const dy = aciFark(a.y - y0), hd = a.v * dt > 1e-4 ? clamp(Math.atan(dy / (a.v * dt) * DINGIL) / 0.55, -1, 1) : a.don; a.don += (hd - a.don) * Math.min(1, dt * 9);
    if (a.yol.L - a.s < 0.02) { Object.assign(a, { x: a.px, z: PZ, y: KUZEY, v: 0, don: 0, durum: 'geldi', fren: false }); }
  }
  oyuncuGun(a, dt, giris) {
    const cim = Y.cimMi(a.x, a.z), mx = a.vmax * (cim ? 0.78 : 1), g = giris.ileri; a.don = giris.don; a.fren = g < 0 && a.v > 0.1;
    if (g > 0) a.v += (a.v < 0 ? 6 : a.ivme * (1 - a.v / mx)) * dt; else if (g < 0) a.v += a.v > 0.1 ? -6.5 * dt : -2 * (1 + a.v / 1.6) * dt; else a.v *= Math.exp(-dt * 1.2);
    const hiz = clamp(Math.abs(a.v) / a.vmax), ac = a.don * lerp(0.56, 0.2, hiz); a.y += a.v / DINGIL * Math.tan(ac) * dt; const s = Math.sin(a.y), k = Math.cos(a.y); a.x += s * a.v * dt; a.z += k * a.v * dt; a.yat += (-a.don * hiz * 0.07 - a.yat) * Math.min(1, dt * 6);
    for (let tekrar = 0; tekrar < 2; tekrar++) for (const o of [0.33, -0.33]) { const p = { x: a.x + s * o, z: a.z + k * o }, x = p.x, z = p.z; this.olay.engel(p, 0.36, a); const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < 1e-4) continue; a.x += dx; a.z += dz; const nx = dx / d, nz = dz / d, c = s * nx + k * nz, vn = a.v * c; a.y += o * (k * nx - s * nz) * Math.min(d, 0.05) * 2; if (vn < 0) { a.v *= 1 - 1.2 * c * c; if (vn < -0.8) { a.sek = Math.min(0.05, -vn * 0.012); this.olay.carpti?.(-vn, a); } } }
    if (Math.abs(a.v) > 1.5 && cim && Math.random() < dt * 12) this.duman.ekle(a.x - s * 0.5, 0.06, a.z - k * 0.5, { vx: -s * 0.4, vy: 0.35, vz: -k * 0.4, r: [0.42, 0.37, 0.28], b0: 0.08, b1: 0.55, al: 0.16, o: 0.8 });
  }
  ciz(a) { const u = a.m.userData; a.m.position.set(a.x, a.sek, a.z); a.m.rotation.set(0, a.y, a.yat); u.don(a.don); }
  sesGun(a) {
    if (!this.ses.c) return; const p = { x: a.x, y: 0.4, z: a.z }; a.ses ||= this.ses.dongu(a.i ? 'akulu' : 'atv', { pos: p, hacim: 0, yakin: 1.8, dusus: 1.5 }); if (!a.ses) return; const v = Math.abs(a.v), ac = a.durum === 'tur' || a.durum === 'oyuncu', ben = a === this.oyuncu;
    a.ses.konum(p.x, p.y, p.z); if (a.i) { a.ses.hacim(ac ? Math.min(0.5, v * (ben ? 0.11 : 0.16)) : 0); a.ses.hiz(0.8 + v * 0.14); } else { a.ses.hacim(ac ? (ben ? 0.32 : 0.26) + v * 0.03 : 0); a.ses.hiz(0.85 + v * 0.11); }
  }
  // giris: {ileri, don}; oyun: {x, z, yaya, aile}
  guncelle(dt, t, giris, oyun) {
    const yaya = oyun.yaya ? { x: oyun.x, z: oyun.z, r: 0.28 } : null, g = this.gorevli, yakin = yaya && Math.hypot(yaya.x - g.x, yaya.z - g.z) < 5; if (yaya) for (const a of this.a) if (a.ayrildi && Math.hypot(yaya.x - g.x, yaya.z - g.z) > 22) a.ayrildi = false;
    for (const a of this.a) {
      if (a.durum === 'tur') this.turGun(a, dt, yaya, oyun.aile); else if (a.durum === 'oyuncu') this.oyuncuGun(a, dt, giris);
      else if (a.durum === 'park') { // oyuncu aracın başındaysa çocuklar bekler
        const basinda = yaya && Math.hypot(yaya.x - a.x, yaya.z - a.z) < 1.9; if (!a.ayrildi && !basinda && (a.bekle -= dt) < 0 && !this.is) { const c = this.sira.find(q => !q.bindi && !q.yol.length); if (c) { this.sira.push(...this.sira.splice(this.sira.indexOf(c), 1)); c.bindi = true; c.yol = [[-5.6, ARKA], [this.yan(a), ARKA], [this.yan(a), PZ]]; a.durum = 'binis'; this.gorevliGit(a); this.is = { a, c, tip: 'bin', asama: 0, t: 0 }; } }
      } else if (a.durum === 'geldi' && !this.is) { a.durum = 'inis'; this.gorevliGit(a); this.is = { a, c: a.cocuk, tip: 'in', asama: 0, t: 0 }; }
      a.sek *= Math.exp(-dt * 9); if (a.durum !== 'oyuncu') a.yat = 0; this.ciz(a); const u = a.m.userData; for (const w of u.teker) w.rotation.x += a.v * dt / u.r; const ac = a.durum === 'tur' || a.durum === 'oyuncu'; u.far(ac ? 0.12 + this.gece * 0.9 : 0); u.fren(a.fren ? 1 : ac ? this.gece * 0.3 : 0);
      if (a.cocuk && a.cocuk.k.grup.parent === a.m) { a.cocuk.k.bin(t, u.poz, a.don); a.cocuk.x = a.x; a.cocuk.z = a.z; if (a.durum === 'tur' && Math.random() < dt * 0.09) this.ses.cal('cocuk', { pos: { x: a.x, y: 0.9, z: a.z }, hacim: 0.3, yakin: 2, menzil: 18 }); }
      if (!a.i && ac && Math.random() < dt * 7) this.duman.ekle(a.x - Math.sin(a.y) * 0.6 - Math.cos(a.y) * 0.13, 0.36, a.z - Math.cos(a.y) * 0.6 + Math.sin(a.y) * 0.13, { vx: 0.05, vy: 0.2, vz: 0, r: [0.6, 0.6, 0.63], b0: 0.03, b1: 0.28, al: 0.1, o: 0.8 }); this.sesGun(a);
    }
    if (!this.isGun(dt, t)) { const bos = this.yurut(g, dt, t, yakin ? Math.atan2(yaya.x - g.x, yaya.z - g.z) : KUZEY + 0.5); if (bos) g.k.dur(t); }
    for (const c of this.sira) if (!c.bindi) { const bos = this.yurut(c, dt, t, -Math.PI / 2 - 0.5); if (bos && c.k.dur(t) !== false) { c.k.k.kok.position.y += Math.max(0, Math.sin(t * 1.3 + c.k.faz * 3)) ** 12 * 0.03; } }
    const o = this.oyuncu; if (o) { const u = o.m.userData; this.kendi.bin(t, u.buyuk, o.don); this.kendi.k.bas.scale.setScalar(this.gor3 ? 1 : 0.001); }
    // tek gerçek far ışığı: oyuncunun, yoksa turdaki en yakın aracın önünde
    const f = o || this.a.filter(a => a.durum === 'tur').sort((p, q) => Math.hypot(p.x - oyun.x, p.z - oyun.z) - Math.hypot(q.x - oyun.x, q.z - oyun.z))[0]; this.isik.intensity = f ? smooth(0.2, 1, this.gece) * 38 : 0; if (f) { const s = Math.sin(f.y), k = Math.cos(f.y); this.isik.position.set(f.x + s * 0.72, 0.52, f.z + k * 0.72); this.isik.target.position.set(f.x + s * 6, 0.05, f.z + k * 6); }
  }
}
