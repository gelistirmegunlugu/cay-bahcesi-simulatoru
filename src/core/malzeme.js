import * as THREE from 'three';
import * as D from './dokular.js';

// Nokta ve koni ışıkları: piksel menzil dışındaki veya sönük ışığı hiç hesaplamaz (sonuç aynı, iş çok daha az).
// Döngü açılmadan kalır; eski ekran kartı sürücüleri böylece gölgelendiriciyi birkaç kat hızlı derler.
{
  const K = THREE.ShaderChunk, bas = '#pragma unroll_loop_start', son = '#pragma unroll_loop_end', RE = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  const degis = (s, tur, f) => { const i = s.indexOf(`#if ( NUM_${tur}_LIGHTS > 0 )`), a = s.indexOf(bas, i), b = s.indexOf(son, a) + son.length; if (i < 0 || a < 0) throw new Error(`ışık döngüsü bulunamadı: ${tur}`); return s.slice(0, a) + f(s.slice(a, b)) + s.slice(b); };
  let s = K.lights_fragment_begin;
  const yakin = (ad, bilgi) => `for ( int i = 0; i < NUM_${ad.toUpperCase()}_LIGHTS; i ++ ) {
    ${ad}Light = ${ad}Lights[ i ]; vec3 lV = ${ad}Light.position - geometryPosition;
    if ( ${ad}Light.color.r + ${ad}Light.color.g + ${ad}Light.color.b > 0.0 && ( ${ad}Light.distance <= 0.0 || dot( lV, lV ) < ${ad}Light.distance * ${ad}Light.distance ) ) {
      ${bilgi}( ${ad}Light, geometryPosition, directLight );
      if ( directLight.visible ) { ${RE} }
    }
  }`;
  s = degis(s, 'POINT', () => yakin('point', 'getPointLightInfo'));
  s = degis(s, 'SPOT', () => yakin('spot', 'getSpotLightInfo'));
  // güneşe sırtı dönük piksel gölge haritasını okumaz
  s = degis(s, 'DIR', (d) => d.replace('#if defined( USE_SHADOWMAP )', 'if ( dot( geometryNormal, directLight.direction ) > 0.0 ) {\n#if defined( USE_SHADOWMAP )').replace(RE, RE + ' }'));
  K.lights_fragment_begin = s;
  // gölge haritasının küçük kopyası yok: düzey açıkça 0 verilince Direct3D derleyicisi dallanmayı bozmaz, görüntü aynı kalır
  K.shadowmap_pars_fragment = K.shadowmap_pars_fragment.replace(/texture\( shadowMap, (vec3\( shadowCoord\.xy \+ vogelDiskSample.*?, shadowCoord\.z \)) \)/g, 'textureLod( shadowMap, $1, 0.0 )');
  if (!K.shadowmap_pars_fragment.includes('textureLod( shadowMap')) throw new Error('gölge okuması bulunamadı');
}

export const M = {};
const S = (n, o) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...o }); m.name = n; return (M[n] = m); };
const F = (n, o) => { const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, ...o }); m.name = n; return (M[n] = m); };
const v2 = (a) => new THREE.Vector2(a, a);
// Düz (dokusuz) malzemeler birbirinden yalnız renk, pürüz ve metallikle ayrılır. Bu değerler köşeye yazılınca
// krom, lastik, boya... tek malzemeyle, tek çizimde çıkar. Takim.kur bunu kendiliğinden yapar.
const DUZ = ['pirinc', 'krom', 'celik', 'boya', 'boyaMetal', 'mat', 'plastik', 'lastik', 'dokum'];
export const pmMalz = (o) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...o }); m.onBeforeCompile = (s) => {
  s.vertexShader = 'attribute vec4 pm; varying vec2 vPm;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPm = pm.xy;');
  s.fragmentShader = 'varying vec2 vPm;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vPm.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vPm.y;'); }; m.customProgramCacheKey = () => 'pm'; return m; };

export function malzemeKur() {
  S('parke', { ...D.parkeDoku(), roughness: 1 });
  S('mozaik', { ...D.mozaikDoku(), roughness: 1 });
  S('ahsap', { ...D.ahsapDoku(150, 92, 50, { tahta: 6, metre: 1.02 }), roughness: 1 });          // gişe lambrisi
  S('kereste', { ...D.ahsapDoku(172, 118, 70, { tahta: 4, derz: false, metre: 0.9 }), roughness: 1 });
  S('masaTahta', { ...D.ahsapDoku(186, 128, 74, { tahta: 6, metre: 0.9, vernik: 0.42 }), roughness: 1 });
  S('cimZemin', { ...D.cimZemin(), roughness: 1 });
  S('asfalt', { ...D.asfaltDoku(), roughness: 1 });
  S('toprak', { ...D.cakilToprak(), roughness: 1 });
  S('kabuk', { ...D.kabukDoku(), roughness: 1 });
  S('sac', { ...D.sacZemin(), metalness: 1, roughness: 1 });
  S('baklava', { ...D.baklavaSac(), metalness: 1, roughness: 1 });
  S('paslanmaz', { ...D.fircaliSac(208, 211, 215, 0.13), metalness: 1, roughness: 1, normalScale: v2(0.35) }); cevreYansit(M.paslanmaz, 1);
  S('galvaniz', { ...D.fircaliSac(222, 225, 229, 0.3), metalness: 1, roughness: 1, normalScale: v2(0.35), side: THREE.DoubleSide }); cevreYansit(M.galvaniz, 0.45);
  S('kiremit', { ...D.kiremit(), roughness: 1 });
  S('beton', { ...D.betonDoku(), roughness: 1 });
  S('kaldirim', { ...D.kaldirimDoku(), roughness: 1 }); S('siva', { ...D.sivaDoku(), roughness: 1 }); S('sariPlak', { ...D.kabartmaDoku(), roughness: 1 });
  S('bordoBranda', { ...D.brandaDoku(134, 26, 44), roughness: 1, side: THREE.DoubleSide });
  S('turuncuBranda', { ...D.brandaDoku(226, 84, 34), roughness: 1, side: THREE.DoubleSide, emissive: 0xff4a10, emissiveIntensity: 0.14 });
  S('kremBranda', { ...D.brandaDoku(232, 218, 190), roughness: 1, side: THREE.DoubleSide, emissive: 0xffe8c0, emissiveIntensity: 0.08 });
  S('maviBranda', { ...D.brandaDoku(28, 104, 196), roughness: 0.5, side: THREE.DoubleSide }); S('islak', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55 });
  S('pvc', { ...D.pvcDoku(), roughness: 1 });
  S('pirinc', { color: 0xd9a545, metalness: 1, roughness: 0.24 });
  S('krom', { color: 0xc4c8cc, metalness: 1, roughness: 0.15 });
  S('celik', { color: 0x9aa0a6, metalness: 0.9, roughness: 0.42 });
  S('boya', { roughness: 0.48, metalness: 0.0 });                 // renk köşelerden gelir
  S('boyaMetal', { roughness: 0.42, metalness: 0.35 });
  S('mat', { roughness: 0.92 });
  S('plastik', { roughness: 0.35 });
  S('lastik', { roughness: 0.78 });
  S('dokum', { color: 0x2c2b2a, roughness: 0.72, metalness: 0.55 });
  S('kumas', { roughness: 0.95, side: THREE.DoubleSide });
  S('ortu', { map: D.potikare(), roughness: 0.9 }); M.ortu.map.repeat.setScalar(1 / 0.5);
  F('porselen', { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  F('cam', { color: 0xffffff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.2, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide });
  F('arabaCam', { color: 0x11181c, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.62, envMapIntensity: 1.4 });
  F('cay', { color: 0xa32005, roughness: 0.05, emissive: 0x7a1500, emissiveIntensity: 0.35 });
  camYap(M.cam, 0.05);
  M.cam.userData.golgesiz = M.arabaCam.userData.golgesiz = M.cay.userData.golgesiz = true;
  const isik = (n, c, k) => { const m = S(n, { color: 0x222222, emissive: c, emissiveIntensity: k, roughness: 0.4 }); m.userData.golgesiz = true; return m; };
  isik('neonBeyaz', 0xeef4ff, 2.6); isik('neonKirmizi', 0xff2038, 2.6); isik('neonPembe', 0xffb08a, 2.4); isik('ampul', 0xffb45a, 1);
  const t = D.telOrgu(); t.repeat.setScalar(1 / 0.6);
  S('tel', { map: t, alphaTest: 0.35, transparent: false, side: THREE.DoubleSide, metalness: 0.8, roughness: 0.4 }); M.tel.userData.golgesiz = true;
  // rüzgârlı çam ibresi
  M.ibre = new THREE.MeshStandardMaterial({ map: D.ibreDoku(), alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.85, vertexColors: true, name: 'ibre' });
  M.yaprak = new THREE.MeshStandardMaterial({ map: D.yaprakDoku(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8, vertexColors: true, name: 'yaprak' });
  M.toplu = pmMalz({ name: 'toplu' }); for (const n of DUZ) M[n].userData.toplu = M.toplu;
  M.ibre.color.setRGB(1.75, 1.95, 1.6); for (const m of [M.ibre, M.yaprak]) { ruzgar(m, 0.055); m.alphaToCoverage = true; }
  return M;
}
// gerçekçi ince cam: ortası saydam, kenarı ve parlamaları görünür
export function camYap(m, taban = 0.05, kenar = 0.55) {
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
    { float fr = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.6); vec3 sp = totalSpecular; float l = max(sp.r, max(sp.g, sp.b));
      diffuseColor.a = clamp(${taban.toFixed(3)} + fr * ${kenar.toFixed(3)} + l * .55, 0., 1.); outgoingLight = (totalDiffuse * .35 + sp * 1.5) ; }
    #include <opaque_fragment>`); };
}
// Parlak sac: gökyüzü haritasında olmayan ağaç/yapı siluetlerini yansımaya dikey koyu-açık şeritler olarak katar
export function cevreYansit(m, k) {
  const ara = 'vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );';
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace(ara, `${ara}
      { float a = atan(reflectVec.x, reflectVec.z), f = smoothstep(.28, .72, .5 + .3 * sin(a * 4. + .6) + .24 * sin(a * 9. + 2.1)); envMapColor.rgb *= mix(1., mix(.2, 1.7, f), ${k.toFixed(3)} * (1. - smoothstep(.45, .9, abs(reflectVec.y))));
        envMapColor.rgb = mix(vec3(dot(envMapColor.rgb, vec3(.3, .59, .11))), envMapColor.rgb, .4) * mix(1.9, 1.2, smoothstep(-.12, .04, reflectVec.y)); }`));
  };
  m.customProgramCacheKey = () => 'cevreYansit' + k;
}
export const zamanU = { value: 0 };
export function ruzgar(m, k) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uZ = zamanU;
    s.vertexShader = 'uniform float uZ;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 wp = position;
      #ifdef USE_INSTANCING
        wp += instanceMatrix[3].xyz;
      #endif
      float a = sin(uZ*1.3 + wp.x*.35 + wp.z*.4)*.6 + sin(uZ*3.1 + wp.y*1.7 + wp.x)*.4;
      transformed.x += a*${k.toFixed(3)}*uv.y; transformed.z += a*${(k * 0.7).toFixed(3)}*uv.y; transformed.y += sin(uZ*2.3+wp.z*2.)*${(k * 0.4).toFixed(3)}*uv.y; }`);
  };
}
