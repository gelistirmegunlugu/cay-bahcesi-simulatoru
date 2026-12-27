// Kroki -> dünya koordinatları (metre). x: sağ (doğu), z: aşağı (güney).
import * as THREE from 'three';

export const DUNYA = { x0: -52, x1: 56, z0: -44, z1: 30 };

export const GISE = { x: -13, z: 4.2, w: 7.6, d: 6.0, h: 2.75, zemin: 0.14 };
GISE.x0 = GISE.x - GISE.w / 2; GISE.x1 = GISE.x + GISE.w / 2;
GISE.z0 = GISE.z - GISE.d / 2; GISE.z1 = GISE.z + GISE.d / 2;

export const PARKE = { x0: -21.5, x1: -3.2, z0: -16, z1: 1.2 };
export const SEMAVER = { x: -14.8, z: -7.6 };

// Çarpışan arabalar: dış çerçeve (yükseltili metal) ve iç pist
export const PIST = { x0: -1.5, x1: 18.5, z0: -13, z1: 18, kenar: 1.7, hCerceve: 0.42, hZemin: 0.24, tavan: 3.05 };
PIST.ix0 = PIST.x0 + PIST.kenar; PIST.ix1 = PIST.x1 - PIST.kenar;
PIST.iz0 = PIST.z0 + PIST.kenar; PIST.iz1 = PIST.z1 - PIST.kenar;
PIST.girisZ = 5.5;               // 5 numara: batı kenarındaki giriş
PIST.cx = (PIST.x0 + PIST.x1) / 2; PIST.cz = (PIST.z0 + PIST.z1) / 2;

export const POLIGON = { x0: 22, x1: 27.6, z0: -1.2, z1: 13.5 };
export const HAVUZ = { x0: 23, x1: 38, z0: -28, z1: -11.5, kenar: 0.55, su: 0.62 };
export const OTOPARK = { x0: 33, x1: 54, z0: -5, z1: 19 };
export const SERVIS_YOLU = { x0: 41, x1: 54, z0: -32, z1: -5 };   // caddeden otoparka iniş
export const KALDIRIM = { z0: -36.5, z1: -31.6 };                  // kuzeydeki cadde kaldırımı
export const DUVAR = { z: 19.4, x0: 23.5, tas: 39.5, x1: 54.5 };   // beton bina + taş duvar

export const DEV_CAM = { x: 16.2, z: -21.5 };
export const GISE_CAMLARI = [{ x: -20.6, z: 4.6 }, { x: -5.4, z: 4.4 }];

// 6-7-8 ve artırılmış misafir masaları
export const MASALAR = [
  { x: -29, z: -21, no: 6 }, { x: -12.5, z: -25, no: 7 }, { x: -29, z: -5.5, no: 8 },
  { x: -29, z: -13 }, { x: -21, z: -26 }, { x: -4, z: -26 }, { x: 5, z: -25.5 },
  { x: -37, z: -17 }, { x: -37, z: -8.5 }, { x: -29, z: 2.5 },
];

const P = (x, z) => new THREE.Vector3(x, 0, z);
export const patikaEgri = new THREE.CatmullRomCurve3([
  P(-25, -16.6), P(-21, -18.6), P(-15, -19.4), P(-5, -18.8), P(5, -18.2), P(12.5, -17), P(18.2, -14),
  P(20.7, -9.2), P(23, -5.8), P(28, -4.6), P(32, -2.2), P(33.6, 2.5),
], false, 'centripetal');
export const PATIKA_W = 2.5;
export const patikaNoktalar = patikaEgri.getSpacedPoints(160);

export function patikaUzaklik(x, z) {
  let m = 1e9;
  for (const p of patikaNoktalar) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) m = d; }
  return Math.sqrt(m);
}
// patikayı parkeye ve piste bağlayan kısa döşemeler
export const BAGLANTI = [
  { x0: -13.5, x1: -10.9, z0: -18.4, z1: -15.9 },
  { x0: -3.3, x1: -1.45, z0: 3.6, z1: 7.4 },
  { x0: -5.2, x1: -3.1, z0: -3.4, z1: 1.2 },
  { x0: -3.3, x1: -1.45, z0: -3.4, z1: 3.7 },
];
export const icinde = (r, x, z, m = 0) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;

export function cimMi(x, z) {
  if (icinde(PARKE, x, z, 0.1) || icinde(PIST, x, z, 0.1) || icinde(HAVUZ, x, z, 0.35) || icinde(OTOPARK, x, z, 0.1)) return false;
  if (icinde({ x0: GISE.x0, x1: GISE.x1, z0: GISE.z0, z1: GISE.z1 }, x, z, 0.1)) return false;
  if (icinde(POLIGON, x, z, -0.2)) return false;
  for (const b of BAGLANTI) if (icinde(b, x, z, 0.05)) return false;
  if (patikaUzaklik(x, z) < PATIKA_W / 2 + 0.2) return false;
  if (icinde(SERVIS_YOLU, x, z, 0.1) || z < KALDIRIM.z1 + 0.05) return false;
  if (z > DUVAR.z - 0.2 && x > DUVAR.x0) return false;
  return true;
}

// Yürünebilir zemin yüksekliği
export function zeminY(x, z) {
  if (icinde(PIST, x, z)) {
    const ic = x > PIST.ix0 && x < PIST.ix1 && z > PIST.iz0 && z < PIST.iz1;
    return ic ? PIST.hZemin : PIST.hCerceve;
  }
  // giriş basamağı
  if (x > PIST.x0 - 0.55 && x <= PIST.x0 && Math.abs(z - PIST.girisZ) < 1.9) return 0.21;
  if (x > GISE.x0 && x < GISE.x1 && z > GISE.z0 && z < GISE.z1) return GISE.zemin;
  if (icinde(HAVUZ_PLATFORM, x, z)) {
    const t = (x - (HAVUZ_PLATFORM.x0)) / 1.2; // batıdan basamaklı çıkış
    return t < 0.33 ? 0.22 : t < 0.66 ? 0.44 : t < 1 ? 0.62 : 0.8;
  }
  return 0;
}
// Havuzun güney kenarındaki biniş platformu
export const HAVUZ_PLATFORM = { x0: 27.2, x1: 31.4, z0: -11.6, z1: -9.6 };
