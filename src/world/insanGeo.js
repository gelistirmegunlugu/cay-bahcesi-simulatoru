// İnsan geometrisi: gövde, giysi, yüz ve eller uzaklık alanından örülür. Hem oyunda hem işçide (insanIsci.js) çalışır
import * as THREE from 'three';
import { loft, lerp, smooth, clamp } from '../core/geo.js';
import { sdfAg, smin, smax, elips, koni } from '../core/yuzey.js';

// kemik: [ad, ebeveyn, x,y,z] (dünya konumu, 1.72 m yetişkin)
export const K = [['kok', -1, 0, 0.93, 0], ['bel', 0, 0, 1.05, 0], ['gogus', 1, 0, 1.22, 0], ['boyun', 2, 0, 1.46, -0.01], ['bas', 3, 0, 1.53, 0],
  ['kolL', 2, 0.179, 1.385, 0], ['dirL', 5, 0.212, 1.115, 0], ['elL', 6, 0.225, 0.86, 0], ['kolR', 2, -0.179, 1.385, 0], ['dirR', 8, -0.212, 1.115, 0], ['elR', 9, -0.225, 0.86, 0],
  ['bacL', 0, 0.09, 0.9, 0], ['dizL', 11, 0.095, 0.49, 0.005], ['ayL', 12, 0.097, 0.09, -0.01], ['bacR', 0, -0.09, 0.9, 0], ['dizR', 14, -0.095, 0.49, 0.005], ['ayR', 15, -0.097, 0.09, -0.01]];
export const ID = Object.fromEntries(K.map((k, i) => [k[0], i]));

function agirlik(g, f) { // f(x,y,z)-> [[kemik,w],[kemik,w]]
  const p = g.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { f(p.getX(i), p.getY(i), p.getZ(i)).forEach(([b, w], k) => { si[i * 4 + k] = b; sw[i * 4 + k] = w; }); }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g;
}
const gec = (a, b, v, lo, hi) => { const t = smooth(lo, hi, v); return [[a, 1 - t], [b, t]]; };
const halka = (cx, y, cz, rx, rz, n = 18) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.28319; return [cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz]; });
const tup = (list, n, o = {}) => loft(list.map(l => halka(l[0], l[1], l[2], l[3], l[4], n)), { kapali: true, bas: true, son: true, ters: list[0][1] < list.at(-1)[1], ...o });

// ---- gövde parçaları: uzaklık alanı olarak tanımlanır, biçime göre önbelleğe alınır
export const KA = 0.8, BA = 0.12;
const cK = Math.cos(KA), sK = Math.sin(KA), cB = Math.cos(BA), sB = Math.sin(BA), OMZ = [0.179, 1.385], KLC = [0.09, 0.9];
// duruş uzayı (kollar 46° açık) -> asılı uzay
const kolQ = (s, x, y) => { const a = x * s - OMZ[0], b = y - OMZ[1]; return [OMZ[0] + a * cK + b * sK, OMZ[1] - a * sK + b * cK]; }, bacQ = (s, x, y) => { const a = x * s - KLC[0], b = y - KLC[1]; return [KLC[0] + a * cB + b * sB, KLC[1] - a * sB + b * cB]; };
const kolT = (s, x, y) => { const a = x - OMZ[0], b = y - OMZ[1]; return [s * (OMZ[0] + a * cK - b * sK), OMZ[1] + a * sK + b * cK]; }, bacT = (s, x, y) => { const a = x - KLC[0], b = y - KLC[1]; return [s * (KLC[0] + a * cB - b * sB), KLC[1] + a * sB + b * cB]; };
const govdeA = (x, y) => y < 1.0 ? [[ID.kok, 1]] : y < 1.12 ? gec(ID.kok, ID.bel, y, 0.99, 1.11) : gec(ID.bel, ID.gogus, y, 1.13, 1.27);
const kolA = (L, y) => y > 0.95 ? gec(ID['dir' + L], ID['kol' + L], y, 1.075, 1.155) : gec(ID['el' + L], ID['dir' + L], y, 0.845, 0.885);
const bacA = (x, y) => { const L = x > 0 ? 'L' : 'R', [, h] = bacQ(x > 0 ? 1 : -1, x, y); if (h > 0.76) { const u = smooth(0.84, 0.97, y), t = smooth(-0.035, 0.035, x); return [[ID.kok, u], [ID.bacL, (1 - u) * t], [ID.bacR, (1 - u) * (1 - t)]]; } return h > 0.22 ? gec(ID['diz' + L], ID['bac' + L], h, 0.44, 0.55) : gec(ID['ay' + L], ID['diz' + L], h, 0.08, 0.13); };
const onbellek = new Map(), bir = (ad, f) => { let g = onbellek.get(ad); if (!g) { g = f(); onbellek.set(ad, g); } return g; };
const agirlikli = (g, f) => agirlik(g, f);
const boyunAlan = (x, y, z, kad) => koni(x, y, z, 0, 1.40, -0.024, 0, 1.57, -0.012, kad ? 0.046 : 0.053, kad ? 0.041 : 0.049);

function gomlek(kad, kl, uzun, h) { return bir(`g${kad}${kl}${uzun}${h}`, () => { const K0 = kl * 0.3, sin = Math.sin, bitis = uzun ? 0.892 : 1.165;
  const f = (x, y, z) => { const a = Math.abs(x); let d = elips(a, y, z, 0, 1.265, -0.002, kad ? 0.142 : 0.166, 0.18, kad ? 0.102 : 0.114);
    d = smin(d, koni(a, y, z, 0.02, 1.44, -0.022, kad ? 0.135 : 0.155, 1.392, -0.012, 0.045, kad ? 0.046 : 0.054), 0.06); d = smin(d, elips(a, y, z, 0, 1.07, 0.004 + K0 * 0.06, (kad ? 0.128 : 0.15) + K0 * 0.05, 0.17, 0.1 + K0 * 0.1), 0.08); d = smin(d, elips(a, y, z, 0, 0.92, -0.008, (kad ? 0.18 : 0.174) + K0 * 0.034, 0.13, 0.136 + K0 * 0.034), 0.08); if (kad) d = smin(d, elips(a, y, z, 0.068, 1.262, 0.078, 0.062, 0.062, 0.046), 0.05); else d = smin(d, elips(a, y, z, 0.075, 1.3, 0.07, 0.075, 0.06, 0.04), 0.06);
    const [qx, qy] = kolQ(1, a, y), kk = kad ? 0.87 : 1; let k = koni(qx, qy, z, 0.176, 1.378, -0.006, 0.212, 1.115, 0, 0.056 * kk, 0.044 * kk); if (uzun) k = smin(k, koni(qx, qy, z, 0.212, 1.115, 0, 0.225, 0.86, 0, 0.044 * kk, 0.034 * kk), 0.02); else k = Math.min(k, 9); k -= 0.004 * Math.max(0, 1 - Math.abs(qy - bitis - 0.012) / 0.014) ** 0.5; k = smax(k, bitis - qy, 0.006); d = smin(d, k, 0.05);
    // kumaş kırışıkları: dirsek, koltukaltı, bel
    const diz = Math.exp(-(((qy - 1.115) / 0.06) ** 2)) * (a > 0.2 ? 1 : 0), bel = Math.exp(-(((y - 1.02) / 0.09) ** 2)), kol2 = Math.exp(-(((qy - 1.27) / 0.07) ** 2) - ((a - 0.2) / 0.09) ** 2); d += diz * sin(qy * 150 + z * 60) * 0.0028 + bel * sin(y * 75 + x * 22 + sin(z * 30) * 1.4) * 0.0032 + kol2 * sin((x * 60 + y * 90) + z * 30) * 0.0025 + sin(x * 31 + y * 17) * sin(z * 37 + y * 11) * 0.0016;
    d = smax(d, 0.845 + sin(x * 19) * 0.004 - y, 0.012); d = smax(d, -(koni(a, y, z, 0, 1.425, -0.026, 0, 1.6, 0.02, kad ? 0.056 : 0.06, 0.07)), 0.008); const yaka = Math.hypot(Math.hypot(x, (z + 0.018) * 0.98) - (kad ? 0.058 : 0.063), y - 1.452 - (z + 0.018) * -0.22) - 0.0095; return smin(d, yaka, 0.008); };
  const g = sdfAg(f, [-0.62, 0.81, -0.22], [0.62, 1.5, 0.26], h); return agirlikli(g, (x, y, z) => { const s = x > 0 ? 1 : -1, L = s > 0 ? 'L' : 'R', dx = x * s - OMZ[0], dy = y - OMZ[1], al = dx * sK - dy * cK, [qx, qy] = kolQ(s, x, y), en = Math.hypot(qx - 0.179 - (1.385 - qy) * 0.1, z), w = smooth(-0.05, 0.045, al) * (1 - smooth(0.075, 0.115, en)); if (w < 0.01) return govdeA(x, y); if (w > 0.99) return kolA(L, qy); return [[ID['kol' + L], w], ...govdeA(x, y).map(([b, v]) => [b, v * (1 - w)])]; }); }); }

function pantolon(kad, kl, h) { return bir(`p${kad}${kl}${h}`, () => { const K0 = kl * 0.3, f = (x, y, z) => { const a = Math.abs(x), [qx, qy] = bacQ(1, a, y); let d = elips(a, y, z, 0, 0.945, -0.006, (kad ? 0.163 : 0.153) + K0 * 0.03, 0.12, 0.112 + K0 * 0.025); d = smin(d, elips(a, y, z, 0.075, 0.9, -0.055, 0.085, 0.09, 0.07), 0.05); let k = koni(qx, qy, z, 0.09, 0.88, -0.002, 0.095, 0.5, 0.004, 0.086 + K0 * 0.012, 0.061); k = smin(k, koni(qx, qy, z, 0.095, 0.5, 0.004, 0.097, 0.06, -0.012, 0.059, 0.053), 0.03); k = smin(k, elips(qx, qy, z, 0.096, 0.35, -0.022, 0.05, 0.12, 0.048), 0.03);
    k += Math.exp(-(((qy - 0.49) / 0.06) ** 2)) * Math.sin(qy * 130 + z * 50) * 0.0026 + Math.exp(-(((qy - 0.11) / 0.06) ** 2)) * Math.sin(qy * 160 + qx * 40) * 0.003; k = smax(k, 0.045 - qy, 0.006); return smin(d, k, 0.035); };
  return agirlikli(sdfAg(f, [-0.28, 0.02, -0.18], [0.28, 1.08, 0.2], h), bacA); }); }

// yüz: kafatası, elmacık, çene, burun, kulak ve boyun tek yüzey
function kafa(kad, v, h, co) { return bir(`k${kad}${v}${h}${co}`, () => { const w = [0, 0.004, -0.003, 0.002][v], bur = co ? -0.011 : [-0.002, 0.002, 0, -0.004][v] + (kad ? -0.005 : 0), bk = co ? 0.82 : kad ? 0.9 : 1, ce = co ? -0.007 : (kad ? -0.008 : -0.002) + [0, 0.002, -0.002, 0.003][v];
  const f = (x, y, z) => { const a = Math.abs(x); let d = elips(a, y, z, 0, 1.668, -0.012, 0.0755 + w * 0.5, 0.083, 0.095); d = smin(d, elips(a, y, z, 0, 1.606, 0.022, 0.061 + w, 0.088, 0.066), 0.035); d = smin(d, elips(a, y, z, 0, 1.562, 0.026, 0.045 + ce, 0.036, 0.048), 0.028); d = smin(d, elips(a, y, z, 0, 1.532, 0.063, 0.019 + ce * 0.5, 0.014, 0.017), 0.028); d = smin(d, elips(a, y, z, 0.042, 1.61, 0.056, 0.021, 0.018, 0.022), 0.026);
    d = smin(d, koni(a, y, z, 0.006, 1.66, 0.083, 0.04, 1.661, 0.07, kad || co ? 0.006 : 0.0088, 0.0075), 0.016); d = smax(d, -elips(a, y, z, 0.031, 1.641, 0.1, 0.0175, 0.0115, 0.0165), 0.013);
    d = smin(d, koni(a, y, z, 0, 1.655, 0.083, 0, 1.615, 0.104 + bur, 0.0062, 0.0088 * bk), 0.014); d = smin(d, elips(a, y, z, 0, 1.6095, 0.1045 + bur, 0.0098 * bk, 0.0088 * bk, 0.0098), 0.007); d = smin(d, elips(a, y, z, 0.0112 * bk, 1.607, 0.0945 + bur * 0.5, 0.0068, 0.0068, 0.009), 0.006); d = smin(d, elips(a, y, z, 0, 1.576, 0.0735, 0.023, 0.014, 0.0125), 0.012);
    d = smin(d, boyunAlan(a, y, z, kad), 0.022); const kx = a - 0.077 - w * 0.5 - (z + 0.012) * -0.35, kd = smax(elips(kx, y, z + (y - 1.628) * 0.18, 0, 1.629, -0.012, 0.0085, 0.031, 0.0185), -elips(kx, y, z, 0.009, 1.634, -0.008, 0.007, 0.019, 0.0105), 0.004); return smin(d, kd, 0.007); };
  return agirlikli(sdfAg(f, [-0.105, 1.41, -0.125], [0.105, 1.765, 0.135], h), (x, y) => y > 1.55 ? [[ID.bas, 1]] : y > 1.49 ? gec(ID.boyun, ID.bas, y, 1.49, 1.555) : gec(ID.gogus, ID.boyun, y, 1.44, 1.49)); }); }

const dene = (z, l) => { for (let i = 1; i < l.length; i++) if (z <= l[i][0]) { const t = clamp((z - l[i - 1][0]) / (l[i][0] - l[i - 1][0])); return lerp(l[i - 1][1], l[i][1], t * t * (3 - 2 * t)); } return l.at(-1)[1]; };
function sacAg(kad, v, h) { return bir(`s${kad}${v}${h}`, () => { const sin = Math.sin, alin = kad ? 1.708 : [1.708, 1.716, 1.702, 1.722][v], hat = kad ? [[-0.1, 1.5], [0.02, 1.56], [0.05, 1.64], [0.075, alin], [0.1, alin + 0.004]] : [[-0.1, 1.556], [-0.045, 1.572], [-0.032, 1.655], [0.004, 1.66], [0.012, 1.625], [0.026, 1.63], [0.038, 1.695], [0.075, alin], [0.1, alin + 0.002]];
  const f = (x, y, z) => { const a = Math.abs(x), ust = smooth(1.66, 1.73, y), tel = sin(x * 210 + z * 90 + sin(y * 60) * 1.2) * 0.0012 + sin(z * 130 - x * 70 + y * 40) * 0.0011, kal = (kad ? 0.011 : 0.0055) + ust * [0.011, 0.007, 0.013, 0.005][v]; let d = elips(a, y, z, 0, 1.667, -0.013, 0.0755 + kal, 0.083 + kal, 0.095 + kal * 0.9);
    d = smin(d, elips(a, y, z, 0, 1.6, -0.035, 0.066, 0.06, 0.062), 0.03); if (!kad && v === 2) d = smin(d, elips(x, y, z, 0.012, 1.742, 0.05, 0.05, 0.018, 0.035), 0.03); d += tel; d = smax(d, dene(z, hat) + sin(x * 160) * 0.0022 - y, 0.007);
    if (kad) { if (v % 2) { d = smin(d, elips(a, y, z, 0, 1.665, -0.128, 0.03, 0.03, 0.028) + tel, 0.012); d = smin(d, koni(a, y, z, 0, 1.655, -0.145, 0, 1.45, -0.135, 0.026, 0.014) + tel * 2, 0.012); } else { let u = elips(a, y, z, 0, 1.52, -0.058, 0.09, 0.13, 0.05); u = smin(u, koni(a, y, z, 0.07, 1.66, 0.014, 0.077, 1.49, 0.012, 0.016, 0.02), 0.03); d = smin(d, u + tel * 1.6, 0.025); } } return d; };
  return agirlikli(sdfAg(f, [-0.13, 1.36, -0.185], [0.13, 1.795, 0.115], h), (x, y) => gec(ID.gogus, ID.bas, y, 1.43, 1.56)); }); }

function ortuAg(h) { return bir(`o${h}`, () => { const f = (x, y, z) => { const a = Math.abs(x), an = Math.atan2(x, z + 0.01); let d = elips(a, y, z, 0, 1.665, -0.014, 0.0885, 0.096, 0.109); d = smin(d, elips(a, y, z, 0, 1.6, 0.006, 0.077, 0.1, 0.084), 0.03); d = smax(d, -elips(a, y, z, 0, 1.622, 0.1, 0.055, 0.0815, 0.07), 0.007); d = smin(d, koni(a, y, z, 0, 1.53, -0.006, 0, 1.46, -0.01, 0.066, 0.076), 0.03); let k = elips(a, y, z, 0, 1.395, 0.004, 0.192, 0.075, 0.137); k += Math.sin(an * 9 + y * 22) * 0.0042 * smooth(1.5, 1.38, y); k = smax(k, 1.345 - 0.05 * smooth(0.02, 0.12, z) * (1 - a * 4) - y, 0.008); d = smin(d, k, 0.05); return d + Math.sin(y * 70 + an * 5) * 0.0016 * smooth(1.58, 1.5, y); };
  return agirlikli(sdfAg(f, [-0.23, 1.27, -0.18], [0.23, 1.79, 0.18], h), (x, y) => gec(ID.gogus, ID.bas, y, 1.43, 1.55)); }); }

function el(h) { return bir(`e${h}`, () => { const f = (x, y, z) => { let d = koni(x, y, z, 0, 0.05, 0, 0, -0.012, 0, 0.0265, 0.023), p = Math.max(Math.abs(x) - 0.004, 0), a = Math.max(Math.abs(y + 0.052) - 0.028, 0), b = Math.max(Math.abs(z - 0.001) - 0.026, 0); d = smin(d, Math.hypot(p, a, b) - 0.0125, 0.02); for (let i = 0; i < 4; i++) { const zi = -0.029 + i * 0.0196, u = [0.82, 0.97, 1, 0.94][i]; d = smin(d, Math.min(koni(x, y, z, 0.002, -0.08, zi * 0.92, -0.007, -0.08 - 0.036 * u, zi, 0.0088, 0.0082), koni(x, y, z, -0.007, -0.08 - 0.036 * u, zi, -0.026, -0.08 - 0.062 * u, zi * 0.97, 0.0082, 0.007)), 0.005); } d = smin(d, koni(x, y, z, -0.004, -0.03, 0.026, -0.014, -0.064, 0.05, 0.0135, 0.0105), 0.014); return smin(d, koni(x, y, z, -0.014, -0.064, 0.05, -0.022, -0.09, 0.054, 0.0102, 0.0082), 0.005); }; return sdfAg(f, [-0.055, -0.17, -0.055], [0.045, 0.035, 0.085], h); }); }
function ayakkabi(h) { return bir(`a${h}`, () => { const f = (x, y, z) => { let d = koni(x, y * 1.05, z, 0, 0.044, -0.05, 0.004, 0.034, 0.125, 0.043, 0.038); d = smin(d, koni(x, y, z, 0, 0.05, -0.03, 0, 0.115, -0.028, 0.044, 0.041), 0.03); d = smin(d, elips(x, y, z, 0, 0.055, 0.06, 0.036, 0.035, 0.06), 0.03); d = smax(d, 0.004 - y, 0.006); return smax(d, y - 0.118, 0.006) - 0.003 * smooth(0.024, 0.016, y); }; return sdfAg(f, [-0.065, -0.01, -0.115], [0.065, 0.14, 0.185], h); }); }

// desen: 0 ten, 1 düz kumaş, 2 ekose, 3 çizgili, 4 saç, 5 çiçekli
export function insanGeo({ tur = 'erkek', ten, sac, ust, alt, ayak = 0x2a211c, biyik, sapka, ortu, uzunKol, kilo = 0, tohum = 1 }, kaba = 1) { // kaba: 1 yakın, 2.3 orta, 3.4 uzak ve gölge (yüz ayrıntısı yok)
  const sade = kaba > 3;
  const parca = [], C = (c) => new THREE.Color(c), kad = tur === 'kadin' ? 1 : 0, cocuk = tur === 'cocuk', kl = cocuk ? 0 : Math.round(kilo * 3), tk = C(ten);
  const ekle = (g, c, f, desen = 1) => { g = g.clone(); const n = g.attributes.position.count, p = g.attributes.position, a = new Float32Array(n * 3), ds = new Float32Array(n).fill(desen), k = C(0); for (let i = 0; i < n; i++) { if (typeof c === 'function') k.copy(c(p.getX(i), p.getY(i), p.getZ(i))); else if (i === 0) k.copy(c?.isColor ? c : C(c)); a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('desen', new THREE.BufferAttribute(ds, 1)); if (f) agirlik(g, f); parca.push(g); return g; };
  const etek = kad && tohum % 3, dU = ortu ? 5 * (tohum % 2) || 1 : cocuk ? [1, 3, 1][tohum % 3] : kad ? [1, 5, 1, 1][tohum % 4] : [1, 2, 3, 2, 1][tohum % 5], B = () => [[ID.bas, 1]], v = tohum % 4;
  ekle(gomlek(kad, kl, !!uzunKol, 0.0155 * kaba), ust, null, dU); ekle(pantolon(kad, kl, 0.0175 * kaba), alt, null, 1);
  // yüz rengi: yanak kızarıklığı, sakal gölgesi, göz çevresi
  const kir = C(0xc05040), sk = C(sac), t1 = C(0), yetis = !kad && !cocuk; ekle(kafa(kad, v, 0.0058 * kaba, cocuk), (x, y, z) => { t1.copy(tk); const a = Math.abs(x); t1.lerp(kir, 0.13 * Math.exp(-(((a - 0.042) / 0.018) ** 2) - ((y - 1.6) / 0.018) ** 2) * smooth(0.03, 0.06, z) + 0.12 * Math.exp(-((x / 0.012) ** 2) - ((y - 1.609) / 0.012) ** 2) * smooth(0.09, 0.105, z) + (a > 0.078 ? 0.14 : 0)); if (yetis) t1.lerp(sk, 0.2 * smooth(1.6, 1.575, y) * smooth(1.515, 1.54, y) * smooth(-0.02, 0.03, z)); t1.multiplyScalar(1 - 0.2 * Math.exp(-(((a - 0.031) / 0.015) ** 2) - ((y - 1.648) / 0.009) ** 2) * smooth(0.05, 0.075, z)); return t1; }, null, 0);
  // gözler: göz akı, iris, bebek tek küre; üst ve alt kapak
  const iris = C([0x3a2210, 0x4a3418, 0x35523c, 0x2a180c][v]), ak = C(0xcfc8be), sy = C(0x080605);
  if (!sade) for (const s of [-1, 1]) { const ex = s * 0.0308, ey = 1.6405, ez = 0.0755, G = new THREE.SphereGeometry(0.0122, 18, 14).rotateX(Math.PI / 2).translate(ex, ey, ez); ekle(G, (x, y, z) => { const q = Math.hypot(x - ex, y - ey) / 0.0122; return z < ez ? ak : q < 0.24 ? sy : q < 0.53 ? iris : ak; }, B, 6);
    const kap = (y0, r, a0, a1, w, c) => { const n = 12, m = 4, R = []; for (let j = 0; j <= m; j++) R.push(Array.from({ length: n + 1 }, (_, i) => { const u = i / n * 2 - 1, th = u * 1.25, e = lerp(a0 * (1 - u * u * 0.85), a1, j / m); return [ex + Math.sin(th) * Math.cos(e) * r * w, ey + y0 + Math.sin(e) * r, ez + Math.cos(th) * Math.cos(e) * r]; })); const g = loft(R, {}); g.computeVertexNormals(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); ekle(g, c, B, 0); };
    kap(0, 0.0136, 0.2, 1.35, 1.05, tk.clone().multiplyScalar(0.8)); kap(0, 0.0131, -0.42, -1.3, 1.03, tk.clone().multiplyScalar(0.84)); kap(0, 0.0141, 0.17, 0.29, 1.07, C(0x1a100a).lerp(tk, kad ? 0.05 : 0.35));
    ekle(new THREE.SphereGeometry(1, 14, 8).scale(0.0165, kad || cocuk ? 0.0021 : 0.0032, 0.0042).rotateZ(s * (0.02 + v * 0.03)).rotateY(s * 0.42).translate(s * 0.0325, 1.6575, 0.0838), sk.clone().multiplyScalar(0.85), B, 4); }
  if (!sade) { const dud = kad ? tk.clone().lerp(C(0xb03a42), 0.55) : tk.clone().lerp(C(0xa04a40), 0.38); ekle(new THREE.SphereGeometry(1, 18, 10).scale(0.0205, 0.0044, 0.0075).translate(0, 1.5788, 0.0862), dud, B, 0); ekle(new THREE.SphereGeometry(1, 18, 10).scale(0.0175, 0.0053, 0.0082).translate(0, 1.5708, 0.0848), dud.clone().multiplyScalar(1.06), B, 0); ekle(new THREE.SphereGeometry(1, 14, 6).scale(0.0195, 0.0011, 0.0064).translate(0, 1.575, 0.0885), dud.clone().multiplyScalar(0.35), B, 0); }
  if (biyik && !sade) for (const s of [-1, 1]) ekle(new THREE.SphereGeometry(1, 16, 10).scale(0.0175, 0.0066, 0.0068).rotateZ(-s * 0.3).rotateY(s * 0.35).translate(s * 0.0128, 1.5885, 0.0895), sk, B, 4);
  if (ortu) ekle(ortuAg(0.0095 * kaba), ortu, null, tohum % 3 ? 5 : 1); else { const s1 = sk.clone().multiplyScalar(1.5), s0 = C(0); ekle(sacAg(kad, v, 0.0072 * kaba), (x, y, z) => s0.copy(sk).lerp(s1, 0.5 + 0.5 * Math.sin(x * 330 + Math.sin(y * 50 + z * 40) * 2)), null, 4); }
  if (sapka) { const u = C(sapka), f = (x, y, z) => smin(smax(elips(x, y, z, 0, 1.735, -0.012, 0.106, 0.036, 0.122), 1.708 - (z + 0.1) * 0.06 - y, 0.01), koni(x, y, z, -0.045, 1.703, 0.082, 0.045, 1.703, 0.082, 0.002, 0.002) + Math.max(0, z - 0.082) * 0 - 0.004, 0.004), g = bir(`h${kaba}`, () => sdfAg(f, [-0.13, 1.67, -0.15], [0.13, 1.79, 0.15], 0.009 * kaba)); ekle(g, u, B, 1); ekle(new THREE.SphereGeometry(1, sade ? 10 : 22, sade ? 4 : 8).scale(0.078, 0.005, 0.052).rotateX(0.24).translate(0, 1.697, 0.088), u.clone().multiplyScalar(0.8), B, 1); }
  // önkol, el, ayakkabı
  const kk = kad ? 0.87 : 1; for (const s of [1, -1]) { const L = s > 0 ? 'L' : 'R', cev = (g) => { if (s < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; } return g; };
    const tasi = (g, T, ox, oy, ay) => { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const [x, y] = T(s, ox + p.getX(i), oy + p.getY(i)); p.setXY(i, x, y); const nx = n.getX(i), ny = n.getY(i), c = Math.cos(ay), q = Math.sin(ay); n.setXY(i, s * (nx * c - ny * q), nx * q + ny * c); } return cev(g); };
    if (!uzunKol) { const g = tup([[0.2, 1.21, 0, 0.041 * kk, 0.042 * kk], [0.2055, 1.165, 0, 0.0405 * kk, 0.0415 * kk], [0.212, 1.11, 0.001, 0.0395 * kk, 0.0405 * kk], [0.2145, 1.065, 0.002, 0.0405 * kk, 0.0405 * kk], [0.217, 1.01, 0.001, 0.038 * kk, 0.037 * kk], [0.2205, 0.945, 0, 0.0325 * kk, 0.031 * kk], [0.2235, 0.89, 0, 0.0275 * kk, 0.026 * kk], [0.225, 0.85, 0, 0.0262 * kk, 0.0245 * kk]], sade ? 7 : kaba > 1 ? 10 : 18); for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); const q = tasi(g, kolT, 0, 0, KA); ekle(q, tk, (x, y) => kolA(L, kolQ(s, x, y)[1]), 0); }
    const e = el(0.0062 * Math.min(kaba, 2.6)).clone(); if (kad) e.scale(0.9, 0.93, 0.9); ekle(tasi(e, kolT, 0.225, 0.855, KA), tk, (x, y) => kolA(L, kolQ(s, x, y)[1]), 0);
    ekle(tasi(ayakkabi(0.0115 * kaba).clone(), bacT, 0.097, 0, BA), (x, y) => bacQ(s, x, y)[1] < 0.02 ? C(0xd6cfc0) : C(ayak), () => [[ID['ay' + L], 1]], 1); }
  if (etek) { const L = tohum % 3 === 1 ? 0.36 : 0.14, n = sade ? 14 : kaba > 1 ? 24 : 56, R = [[1.02, 0.148, 0.122], [0.95, 0.178, 0.14], [0.86, 0.19, 0.15], [0.76, 0.197, 0.156], [0.66, 0.203, 0.16], [0.56, 0.21, 0.165], [0.46, 0.217, 0.17], [L, 0.232, 0.182]].filter((r, i, a) => i === a.length - 1 || r[0] > L + 0.04), g = loft(R.map(([y, rx, rz]) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.28319, p = 1 + Math.sin(a * 11 + 0.6 * Math.sin(a * 3)) * 0.035 * smooth(0.95, 0.4, y); return [Math.cos(a) * rx * p, y, Math.sin(a) * rz * p]; })), { kapali: true, ters: false }); for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
    ekle(g, C(ust).lerp(C(alt), 0.6), (x, y) => { const t = smooth(-0.09, 0.09, x), up = smooth(0.84, 0.97, y), al = 1 - smooth(0.44, 0.56, y); return [[ID.kok, up], [t > 0.5 ? ID.bacL : ID.bacR, (1 - up) * (1 - al) * Math.max(t, 1 - t)], [t > 0.5 ? ID.bacR : ID.bacL, (1 - up) * (1 - al) * Math.min(t, 1 - t)], [t > 0.5 ? ID.dizL : ID.dizR, (1 - up) * al]]; }, ortu ? 5 : 1); }
  return birlestirKemik(parca);
}
// parçaları birleştirir; köşe başına 64 yerine 36 bayt: normal, renk ve ağırlık tam sayıya sığar, desen rengin dördüncü bileşeninde
function birlestirKemik(list) {
  let n = 0, m = 0; for (const g of list) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Int16Array(n * 4), C = new Uint16Array(n * 4), I = new Uint8Array(n * 4), W = new Uint8Array(n * 4), X = n < 65536 ? new Uint16Array(m) : new Uint32Array(m); let o = 0, q = 0;
  for (const g of list) {
    const a = g.attributes, k = a.position.count, nr = a.normal.array, cr = a.color.array, ds = a.desen.array, si = a.skinIndex.array, sw = a.skinWeight.array; P.set(a.position.array, o * 3);
    for (let i = 0; i < k; i++) {
      const d = (o + i) * 4; for (let j = 0; j < 3; j++) { N[d + j] = Math.max(-1, Math.min(1, nr[i * 3 + j])) * 32767; C[d + j] = Math.max(0, Math.min(1, cr[i * 3 + j])) * 65535 + 0.5; } C[d + 3] = ds[i] * 8192;
      let t = 0, b = 0; for (let j = 0; j < 4; j++) { I[d + j] = si[i * 4 + j]; W[d + j] = Math.round(sw[i * 4 + j] * 255); t += W[d + j]; if (W[d + j] > W[d + b]) b = j; } W[d + b] += 255 - t;
    }
    if (g.index) { const x = g.index.array; for (let i = 0; i < x.length; i++) X[q++] = x[i] + o; } else for (let i = 0; i < k; i++) X[q++] = i + o; o += k;
  }
  return { P, N, C, I, W, X };
}
export function geoYap({ P, N, C, I, W, X }) {
  const G = new THREE.BufferGeometry(), B = THREE.BufferAttribute; G.setAttribute('position', new B(P, 3)); G.setAttribute('normal', new B(N, 4, true)); G.setAttribute('color', new B(C, 4, true)); G.setAttribute('skinIndex', new B(I, 4)); G.setAttribute('skinWeight', new B(W, 4, true)); G.setIndex(new B(X, 1));
  G.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3); return G;
}
