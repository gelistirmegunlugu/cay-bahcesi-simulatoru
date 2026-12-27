// Masa lambaları: her masanın şemsiye deliğinden çıkan kuğu boyunlu, emaye şapkalı lamba.
// Işıkları PointLight değildir: 22 ek ışık her pikselde tam hesap isterdi. Yerleri sabit olduğundan
// gölgelendiriciye gömülür, piksel yalnızca menzilindeki lambayı hesaplar; gündüz döngü hiç çalışmaz.
import * as THREE from 'three';
import { Takim, silindir, torna, boru } from '../core/geo.js';
import { M } from '../core/malzeme.js';
import { MASALAR } from './layout.js';

const KOL = 0.24, AMPUL_Y = 2.06, MENZIL = 6, GUC = 20; // kol: şapkanın masa ortasından +z kayması
const guc = new Float32Array(1); // Float32Array malzemelere kopyalanmadan, ortak gider
const f = (v) => v.toFixed(3);
// komşu masaları uzun eksenden bölerek grupla; piksel uzak grupları tek kutu testiyle eler
const bol = (l) => { if (l.length <= 3) return [l]; const g = (k) => Math.max(...l.map(m => m[k])) - Math.min(...l.map(m => m[k])), k = g('x') > g('z') ? 'x' : 'z', s = [...l].sort((a, b) => a[k] - b[k]), o = s.length >> 1; return [...bol(s.slice(0, o)), ...bol(s.slice(o))]; };
const GRUP = bol(MASALAR), SIRA = GRUP.flat();
let bas = 0; const ARALIK = GRUP.map(l => `ivec2(${bas},${bas += l.length})`);
const KUTU = GRUP.map(l => { const [x0, x1] = [Math.min, Math.max].map(q => q(...l.map(m => m.x))), [z0, z1] = [Math.min, Math.max].map(q => q(...l.map(m => m.z + KOL))); return `vec4(${f((x0 + x1) / 2)},${f((z0 + z1) / 2)},${f((x1 - x0) / 2 + MENZIL)},${f((z1 - z0) / 2 + MENZIL)})`; });

THREE.ShaderLib.physical.uniforms.masaIsik = { value: guc };
THREE.ShaderChunk.lights_physical_pars_fragment += `
uniform float masaIsik[1];
const vec4 MASA_KUTU[${GRUP.length}] = vec4[${GRUP.length}](${KUTU.join(',')});
const ivec2 MASA_ARALIK[${GRUP.length}] = ivec2[${GRUP.length}](${ARALIK.join(',')});
const vec2 MASA_YER[${SIRA.length}] = vec2[${SIRA.length}](${SIRA.map(m => `vec2(${f(m.x)},${f(m.z)})`).join(',')});
`;
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace('IncidentLight directLight;', `IncidentLight directLight;
#if defined( STANDARD ) && defined( RE_Direct )
if ( masaIsik[0] > 0.0 ) {
  vec3 mDunya = ( geometryPosition - viewMatrix[3].xyz ) * mat3( viewMatrix ); // görüşten dünyaya
  if ( mDunya.y < ${f(AMPUL_Y + 0.4)} ) for ( int g = 0; g < ${GRUP.length}; g ++ ) {
   vec4 mG = MASA_KUTU[g]; if ( any( greaterThan( abs( mDunya.xz - mG.xy ), mG.zw ) ) ) continue;
   for ( int i = MASA_ARALIK[g].x; i < MASA_ARALIK[g].y; i ++ ) {
    vec3 mL = vec3( MASA_YER[i].x, ${f(AMPUL_Y)}, MASA_YER[i].y + ${f(KOL)} ) - mDunya;
    float mD2 = dot( mL, mL );
    if ( mD2 > ${f(MENZIL * MENZIL)} ) continue;
    float mD = sqrt( mD2 ), mK = mD2 / ${f(MENZIL * MENZIL)}, mS = 1.0 - mK * mK;
    mS *= mS * smoothstep( -0.05, 0.3, mL.y / mD ) / ( mD2 + 1.0 ); // şapkanın üstüne ışık çıkmaz
    if ( mDunya.y < 0.68 ) { // masa tablasının yere düşen gölgesi
      vec2 mT = abs( mDunya.xz + mL.xz * ( 0.72 - mDunya.y ) / mL.y - MASA_YER[i] ) - vec2( 0.41, 0.71 );
      mS *= mix( 0.12, 1.0, smoothstep( -0.05, 0.05, max( mT.x, mT.y ) ) );
    }
    directLight.color = vec3( 1.0, 0.56, 0.25 ) * ( masaIsik[0] * mS );
    directLight.direction = normalize( mat3( viewMatrix ) * mL );
    directLight.visible = true;
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
   }
  }
}
#endif`);

export function masaLambalari(sahne) {
  const T = new Takim(), yesil = 0x1d4a34, ust = AMPUL_Y + 0.16;
  const ampul = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffb866, emissiveIntensity: 0, roughness: 0.3, name: 'masaAmpul' }); ampul.userData.golgesiz = true;
  // direk tek parça boru: masadan çıkar, üstte kıvrılıp şapkaya iner
  T.ekle(M.boyaMetal, boru([[0, 0.46, 0], [0, 1.2, 0], [0, 1.98, 0], [0, 2.22, 0.035], [0, 2.32, KOL / 2], [0, 2.27, KOL - 0.02], [0, ust, KOL]], 0.0125, 48, 10), undefined, undefined, undefined, yesil);
  T.ekle(M.boyaMetal, torna([[0, 0.02], [0.017, 0.02], [0.03, 0.007], [0.034, 0], [0, 0]].reverse(), 20), [0, 0.735, 0], undefined, 1, yesil);
  T.ekle(M.boyaMetal, silindir(0.022, 0.026, 0.06, 16), [0, ust, KOL], undefined, 1, yesil);
  // emaye şapka: dışı yeşil, içi beyaz
  const dis = [[0.026, 0.115], [0.05, 0.105], [0.1, 0.07], [0.15, 0.022], [0.166, 0]], ic = dis.map(([r, y]) => [r - 0.002, y - 0.004]);
  T.ekle(M.boyaMetal, torna([...dis].reverse(), 36), [0, AMPUL_Y + 0.02, KOL], undefined, 1, yesil);
  T.ekle(ampul, torna(ic, 36), [0, AMPUL_Y + 0.02, KOL], undefined, 1, 0xffffff);
  T.ekle(ampul, new THREE.SphereGeometry(0.05, 18, 12), [0, AMPUL_Y + 0.012, KOL], undefined, 1, 0xffffff);
  const m4 = new THREE.Matrix4();
  for (const m of T.kur().children) {
    const im = new THREE.InstancedMesh(m.geometry, m.material, MASALAR.length); MASALAR.forEach((y, i) => im.setMatrixAt(i, m4.makeTranslation(y.x, 0, y.z)));
    im.castShadow = m.castShadow; im.receiveShadow = true; im.computeBoundingSphere(); sahne.add(im);
  }
  return (gece) => { const k = THREE.MathUtils.smoothstep(gece, 0.3, 0.9); guc[0] = GUC * k; ampul.emissiveIntensity = 4.2 * k; };
}
