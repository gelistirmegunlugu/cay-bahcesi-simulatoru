// Çarpışan araba pisti: yükseltili metal çerçeve, sac zemin, tel tavan, bordo branda, floresanlar, disko topu
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { Takim, rng, kutu, silindir, cubuk, loft, yuvarlak, boru, lerp } from '../core/geo.js';
import { A } from '../core/ayar.js';
import { M } from '../core/malzeme.js';
import { tabela, tuval } from '../core/dokular.js';
import { levha } from './yapilar.js';
import { PIST as P } from './layout.js';
import { SARKILAR } from '../core/telefon.js';

export function pistKur(sahne, carp) {
  const T = new Takim(), e = (m, ...a) => T.ekle(M[m], ...a), r = rng(13), yc = P.hCerceve, yz = P.hZemin, tav = yz + P.tavan, W = P.x1 - P.x0, L = P.z1 - P.z0;
  // --- yükseltili çerçeve (köşeleri gönyeli)
  const o = [[P.x0, P.z0], [P.x1, P.z0], [P.x1, P.z1], [P.x0, P.z1]], ic = [[P.ix0, P.iz0], [P.ix1, P.iz0], [P.ix1, P.iz1], [P.ix0, P.iz1]];
  for (let i = 0; i < 4; i++) {
    const a = o[i], b = o[(i + 1) % 4], c = ic[i], d = ic[(i + 1) % 4], g = new THREE.BufferGeometry(), dik = i % 2;
    g.setAttribute('position', new THREE.Float32BufferAttribute([a[0], yc, a[1], b[0], yc, b[1], c[0], yc, c[1], d[0], yc, d[1]], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([a, b, c, d].flatMap(p => dik ? [p[1], p[0]] : [p[0], p[1]]), 2)); g.setIndex([0, 2, 1, 1, 2, 3]); g.computeVertexNormals(); e('baklava', g);
    e('celik', cubuk([a[0], yc + 0.004, a[1]], [c[0], yc + 0.004, c[1]], 0.012, 6));
    // dış etek panelleri
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(len / 1.1); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; e('boyaMetal', yuvarlak(len / n - 0.03, yc - 0.05, 0.05, 0.012, 1), [lerp(a[0], b[0], t), yc / 2 - 0.01, lerp(a[1], b[1], t)], [0, dik ? Math.PI / 2 : 0, 0], 1, [0xb01f2e, 0xf0ead8, 0x1d4f9a, 0xf0ead8][k % 4]); }
    e('krom', cubuk([a[0], yc, a[1]], [b[0], yc, b[1]], 0.022, 8));
    // iç kenar: çarpma bandı (çelik kiriş + lastik)
    const kx = (c[0] + d[0]) / 2, kz = (c[1] + d[1]) / 2, kl = Math.hypot(d[0] - c[0], d[1] - c[1]) + 0.24, nx = [0, 1, 0, -1][i], nz = [-1, 0, 1, 0][i];
    e('celik', kutu(dik ? 0.12 : kl, 0.36, dik ? kl : 0.12), [kx + nx * 0.06, yz + 0.18, kz + nz * 0.06], undefined, 1, 0x777b80); e('lastik', kutu(dik ? 0.05 : kl - 0.2, 0.15, dik ? kl - 0.2 : 0.05), [kx - nx * 0.02, yz + 0.17, kz - nz * 0.02], undefined, 1, 0x222222); e('boyaMetal', kutu(dik ? 0.13 : kl, 0.03, dik ? kl : 0.13), [kx + nx * 0.06, yz + 0.375, kz + nz * 0.06], undefined, 1, 0xe0b020);
  }
  // giriş basamakları (5 numara)
  e('baklava', kutu(0.55, 0.05, 3.8), [P.x0 - 0.275, 0.185, P.girisZ]); e('celik', kutu(0.5, 0.16, 3.7), [P.x0 - 0.26, 0.08, P.girisZ]);
  for (const s of [-1, 1]) { const z = P.girisZ + s * 1.95; e('krom', boru([[P.x0 - 0.5, 0.1, z], [P.x0 - 0.5, 1.0, z], [P.x0 - 0.3, 1.25, z], [P.x0 + 0.9, 1.38, z], [P.x0 + 1.2, 1.3, z], [P.x0 + 1.2, yc, z]], 0.024, 40, 10)); }
  // zemin
  const zg = new THREE.PlaneGeometry(P.ix1 - P.ix0, P.iz1 - P.iz0).rotateX(-Math.PI / 2), uv = zg.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * (P.ix1 - P.ix0), uv.getY(i) * (P.iz1 - P.iz0));
  e('sac', zg, [P.cx, yz, P.cz]);
  // --- direkler
  const pz = [0, 1, 2, 3, 4, 5, 6].map(i => P.z0 + 0.28 + i * (L - 0.56) / 6), px = [P.x0 + 0.28, P.x0 + W / 3, P.x1 - W / 3, P.x1 - 0.28];
  const direk = (x, z) => { e('boyaMetal', silindir(0.07, 0.07, 3.5 - yc, 16), [x, (3.5 + yc) / 2, z], undefined, 1, 0xf2eee2); for (let k = 0; k < 5; k++) e('boyaMetal', silindir(0.0725, 0.0725, 0.24, 16), [x, yc + 0.35 + k * 0.58, z], undefined, 1, 0xb01f2e); e('celik', kutu(0.26, 0.02, 0.26), [x, yc + 0.01, z]); carp.push({ x, z, r: 0.13 }); };
  for (const z of pz) for (const x of [px[0], px[3]]) direk(x, z); for (const z of [pz[0], pz[6]]) for (const x of [px[1], px[2]]) direk(x, z);
  // --- tel tavan: elektrikli kafes
  for (let x = P.ix0 - 0.9; x <= P.ix1 + 0.91; x += 0.45) e('celik', silindir(0.005, 0.005, L - 1.4, 4), [x, tav, P.cz], [Math.PI / 2, 0, 0], 1, 0xd8dce0);
  for (let z = P.iz0 - 0.9; z <= P.iz1 + 0.91; z += 0.45) e('celik', silindir(0.005, 0.005, W - 1.4, 4), [P.cx, tav + 0.009, z], [0, 0, Math.PI / 2], 1, 0xd8dce0);
  // --- makaslar
  const ys = 3.52, yt = 5.15, bey = 0xe4e6e6, xa = P.x0 + 0.28, xb = P.x1 - 0.28, tepe = (x) => lerp(ys + 0.12, yt, 1 - Math.abs(x - P.cx) / (W / 2 - 0.28));
  for (const z of pz) { e('boyaMetal', cubuk([xa, ys, z], [xb, ys, z], 0.032, 8), undefined, undefined, undefined, bey); for (const s of [xa, xb]) e('boyaMetal', cubuk([s, ys + 0.1, z], [P.cx, yt, z], 0.032, 8), undefined, undefined, undefined, bey); const n = 12; for (let i = 0; i < n; i++) { const x0 = lerp(xa, xb, i / n), x1 = lerp(xa, xb, (i + 0.5) / n), x2 = lerp(xa, xb, (i + 1) / n); e('boyaMetal', cubuk([x0, ys, z], [x1, tepe(x1), z], 0.013, 5), undefined, undefined, undefined, bey); e('boyaMetal', cubuk([x1, tepe(x1), z], [x2, ys, z], 0.013, 5), undefined, undefined, undefined, bey); } }
  for (const t of [0, 0.17, 0.34, 0.5, 0.66, 0.83, 1]) { const x = lerp(xa, xb, t), y = tepe(x) + 0.03; e('boyaMetal', cubuk([x, y, pz[0]], [x, y, pz[6]], 0.022, 6), undefined, undefined, undefined, bey); }
  // --- bordo branda (makaslar arasında hafif sarkık)
  for (const s of [-1, 1]) { const rows = []; for (let i = 0; i <= 72; i++) { const u = i / 72, z = lerp(P.z0 - 0.35, P.z1 + 0.35, u), row = [], sk = Math.sin(u * Math.PI * 6) ** 2 * 0.07; for (let j = 0; j <= 14; j++) { const v = j / 14, x = P.cx + s * v * (W / 2 + 0.45); row.push([x, lerp(yt + 0.12, ys + 0.14, v) - sk * Math.sin(v * Math.PI), z]); } rows.push(row); }
    const g = loft(rows, { ters: s > 0 }), q = g.attributes.uv; for (let k = 0; k < q.count; k++) q.setXY(k, q.getX(k) * 11, q.getY(k) * 31); e('bordoBranda', g); }
  for (const z of [P.z0 - 0.3, P.z1 + 0.3]) { const s = new THREE.Shape(); s.moveTo(P.x0 - 0.4, ys + 0.1); s.lineTo(P.x1 + 0.4, ys + 0.1); s.lineTo(P.cx, yt + 0.1); e('bordoBranda', new THREE.ShapeGeometry(s), [0, 0, z]); }
  // --- alın panoları ve ampuller
  const ampul = [], alin = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 1.65), dik = Math.abs(bz - az) > 1, nx = dik ? Math.sign(ax - P.cx) : 0, nz = dik ? 0 : Math.sign(az - P.cz); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = lerp(ax, bx, t), z = lerp(az, bz, t), c = [0xb01f2e, 0xe8b52a, 0x1d4f9a][i % 3], w = len / n - 0.02; e('boyaMetal', kutu(dik ? 0.05 : w, 0.62, dik ? w : 0.05), [x, 3.62, z], undefined, 1, c); e('boyaMetal', new THREE.ConeGeometry(0.36, 0.3, 4, 1), [x, 3.24, z], [Math.PI, 0, 0], dik ? [0.1, 1, w * 1.36 / 0.98] : [w * 1.36 / 0.98, 1, 0.1], c); for (let k = 0; k < 4; k++) { const q = (k + 0.5) / 4 - 0.5; ampul.push([x + (dik ? nx * 0.05 : q * w), 3.86, z + (dik ? q * w : nz * 0.05)], [x + (dik ? nx * 0.05 : q * w), 3.38, z + (dik ? q * w : nz * 0.05)]); } } };
  alin(P.x0 - 0.3, P.z0 - 0.35, P.x0 - 0.3, P.z1 + 0.35); alin(P.x1 + 0.3, P.z0 - 0.35, P.x1 + 0.3, P.z1 + 0.35); alin(P.x0 - 0.3, P.z0 - 0.35, P.x1 + 0.3, P.z0 - 0.35); alin(P.x0 - 0.3, P.z1 + 0.35, P.x1 + 0.3, P.z1 + 0.35);
  // --- floresanlar: V dizilim + çevre
  for (let i = 0; i < 13; i++) { const z = lerp(P.iz0 + 0.6, P.iz1 - 0.6, i / 12); for (const s of [-1, 1]) for (const [k, m] of [[0, 'neonBeyaz'], [0.22, i % 2 ? 'neonPembe' : 'neonBeyaz']]) { const a = [P.cx + s * 0.25, 4.72, z + k], b = [P.cx + s * 1.65, 4.42, z + 0.85 + k]; e(m, cubuk(a, b, 0.019, 8)); } }
  for (const x of [P.ix0 - 0.7, P.ix1 + 0.7]) for (let i = 0; i < 16; i++) { const z = lerp(P.iz0, P.iz1, (i + 0.5) / 16); e(i % 4 === 3 ? 'neonKirmizi' : 'neonBeyaz', silindir(0.019, 0.019, 1.45, 8), [x, 3.42, z], [Math.PI / 2, 0, 0]); }
  for (const z of [P.iz0 - 0.7, P.iz1 + 0.7]) for (let i = 0; i < 9; i++) e(i % 4 === 3 ? 'neonKirmizi' : 'neonBeyaz', silindir(0.019, 0.019, 1.45, 8), [lerp(P.ix0, P.ix1, (i + 0.5) / 9), 3.42, z], [0, 0, Math.PI / 2]);
  // --- kumanda kabini ve hoparlörler
  const kx = P.x0 + 0.62, kzz = P.girisZ + 3.4; e('boyaMetal', yuvarlak(0.5, 0.95, 0.8, 0.03), [kx, yc + 0.475, kzz], undefined, 1, 0x35506b); e('boyaMetal', yuvarlak(0.46, 0.05, 0.76, 0.02), [kx, yc + 0.98, kzz], [0, 0, 0.18], 1, 0xc8ccd0); for (let i = 0; i < 3; i++) e('plastik', silindir(0.032, 0.036, 0.035, 16), [kx, yc + 1.02, kzz - 0.24 + i * 0.14], [0, 0, 0.18], 1, [0xd02020, 0x20a040, 0xe8c020][i]); e('krom', cubuk([kx, yc + 1.0, kzz + 0.24], [kx - 0.06, yc + 1.2, kzz + 0.26], 0.009)); e('plastik', new THREE.SphereGeometry(0.026, 12, 8), [kx - 0.06, yc + 1.2, kzz + 0.26], undefined, 1, 0x111111); carp.push({ x: kx, z: kzz, r: 0.42 });
  // kabindeki telefon: ayağında yan duruyor, kablosu ses sistemine iniyor
  const tx = kx + 0.15, ty = yc + 1.11, tz = kzz - 0.1; T.it([tx, ty, tz], [0, 0, -0.3]); e('plastik', yuvarlak(0.012, 0.086, 0.172, 0.005), undefined, undefined, undefined, 0x15161a); T.cek(); e('plastik', kutu(0.07, 0.02, 0.1), [tx + 0.005, yc + 1.055, tz], [0, 0, 0.18], 1, 0x2a2a2a); e('plastik', boru([[tx, ty, tz + 0.086], [tx + 0.01, ty - 0.01, tz + 0.13], [tx + 0.07, ty - 0.05, tz + 0.15], [kx + 0.26, yc + 0.9, tz + 0.15], [kx + 0.262, yc + 0.5, tz + 0.15]], 0.004, 30, 6), undefined, undefined, undefined, 0xe8e8e8);
  const ekran = levha(sahne, 0.156, 0.074, tuval(312, 148, (g, w, h) => { const d = g.createLinearGradient(0, 0, w, h); d.addColorStop(0, '#5b1a6b'); d.addColorStop(1, '#c2304a'); g.fillStyle = d; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '600 27px Rubik'; SARKILAR.forEach((x, i) => g.fillText(`${i + 1}  ${x.ad}`, 22, 45 + i * 40)); }), [tx - 0.0068 * Math.cos(0.3), ty + 0.0068 * Math.sin(0.3), tz], 0, 0.08); ekran.rotation.set(0, -Math.PI / 2, -0.3, 'ZYX');
  for (const x of [P.x0 + 0.5, P.x1 - 0.5]) for (const z of [P.z0 + 0.7, P.z1 - 0.7]) { const ry = Math.atan2(P.cx - x, P.cz - z); T.it([x, 2.75, z], [0, ry, 0]); e('mat', yuvarlak(0.42, 0.62, 0.34, 0.02), undefined, undefined, undefined, 0x191919); e('mat', silindir(0.15, 0.11, 0.04, 24), [0, -0.1, 0.17], [1.57, 0, 0], 1, 0x3a3a3a); e('mat', silindir(0.06, 0.05, 0.03, 18), [0, 0.18, 0.172], [1.57, 0, 0], 1, 0x4a4a4a); T.cek(); }
  sahne.add(T.kur());
  // alın ampulleri: yürüyen ışık
  const mats = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffb040, emissiveIntensity: 1 })), bg = new THREE.SphereGeometry(0.03, 8, 6), m4 = new THREE.Matrix4(); mats.forEach((m, k) => { const l = ampul.filter((_, i) => (i >> 1) % 3 === k), im = new THREE.InstancedMesh(bg, m, l.length); l.forEach((p, i) => im.setMatrixAt(i, m4.makeTranslation(...p))); im.computeBoundingSphere(); sahne.add(im); });
  // tabelalar
  const t1 = tabela(2048, 280, 'Çarpışan Arabalar', { zemin: '#1a2f6b', yazi: '#ffdf4a', cerceve: '#ff4a3a' }); levha(sahne, 7.4, 1.0, t1, [P.x0 - 0.36, 4.3, P.girisZ], -Math.PI / 2, 0.35); levha(sahne, 7.4, 1.0, t1, [P.cx, 4.3, P.z0 - 0.42], Math.PI, 0.35);
  levha(sahne, 1.2, 0.8, tuval(600, 400, (g, w, h) => { g.fillStyle = '#f4efe0'; g.fillRect(0, 0, w, h); g.fillStyle = '#b01f2e'; g.fillRect(0, 0, w, 80); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 48px Rubik'; g.fillText('DİKKAT', w / 2, 57); g.fillStyle = '#222'; g.font = '500 31px Rubik'; ['Araçlar durmadan inmeyiniz', 'Elinizi dışarı çıkarmayınız', 'Seans 2 dakikadır', '1 araç 1 jeton'].forEach((s, i) => g.fillText(s, w / 2, 145 + i * 64)); }), [P.x0 + 0.205, 1.75, pz[4]], -Math.PI / 2);
  // --- disko topu (çalışmıyor: sabit, tozlu, birkaç aynası düşmüş)
  { const R = 0.34, p = [], n = [], c = [], g = new THREE.BufferGeometry(), rr = rng(3); for (let i = 0; i < 18; i++) { const a0 = i / 18 * Math.PI, a1 = (i + 1) / 18 * Math.PI, m = Math.max(4, Math.round(36 * Math.sin((a0 + a1) / 2))); for (let j = 0; j < m; j++) { const eksik = rr() < 0.045, q = eksik ? R * 0.985 : R, b0 = (j + 0.05) / m * 6.283, b1 = (j + 0.95) / m * 6.283, A0 = a0 + 0.008, A1 = a1 - 0.008, f = (a, b) => [Math.sin(a) * Math.cos(b) * q, Math.cos(a) * q, Math.sin(a) * Math.sin(b) * q], v = [f(A0, b0), f(A0, b1), f(A1, b0), f(A1, b1)], N = new THREE.Vector3(...f((a0 + a1) / 2, (b0 + b1) / 2)).normalize().add(new THREE.Vector3(rr() - 0.5, rr() - 0.5, rr() - 0.5).multiplyScalar(0.12)).normalize(), k = eksik ? 0.03 : 0.72 + rr() * 0.28 - Math.max(0, N.y) * 0.3; for (const t of [0, 1, 2, 1, 3, 2]) { p.push(...v[t]); n.push(N.x, N.y, N.z); c.push(k, k, k); } } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const b = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.07, envMapIntensity: 1.5 })); b.position.set(P.cx, tav + R + 0.05, P.cz); sahne.add(b); const D = new Takim(); D.ekle(M.mat, new THREE.SphereGeometry(R * 0.97, 24, 16), [P.cx, tav + R + 0.05, P.cz], undefined, 1, 0x101010); D.ekle(M.krom, silindir(0.012, 0.012, 0.95, 8), [P.cx, tav + 2 * R + 0.5, P.cz]); D.ekle(M.boyaMetal, silindir(0.07, 0.07, 0.13, 14), [P.cx, tav + 2 * R + 0.13, P.cz], undefined, 1, 0x333333); sahne.add(D.kur()); }
  // --- ıslak gibi parlayan zemin yansıması
  let yan = null;
  if (A.yansima) {
    yan = new Reflector(new THREE.PlaneGeometry(P.ix1 - P.ix0, P.iz1 - P.iz0), { textureWidth: A.yansima, textureHeight: A.yansima, clipBias: 0.002, multisample: 0, shader: {
      name: 'SacYansima', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tN: { value: M.sac.normalMap }, tR: { value: M.sac.roughnessMap } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vU; varying vec3 w; void main(){ vU=textureMatrix*vec4(position,1.); w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D tDiffuse,tN,tR; varying vec4 vU; varying vec3 w; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} void main(){ vec2 u=vU.xy/vU.w; vec2 q=w.xz/4.; vec3 n=texture2D(tN,q).xyz*2.-1.; float r=texture2D(tR,q).g; u+=n.xy*.012; float j=h(gl_FragCoord.xy); vec3 c=vec3(0.); float t=0.;
        for(int i=0;i<12;i++){ float k=(float(i)+j)/12.; float a=k*6.28*2.4; vec2 o=vec2(cos(a)*.35,sin(a)*1.9)*k*.022*(.4+r*1.6); float g=1.-k*.6; c+=min(texture2D(tDiffuse,u+o).rgb,vec3(4.))*g; t+=g; } c/=t;
        vec3 v=normalize(cameraPosition-w); float f=.16+.6*pow(1.-max(v.y,0.),3.2); gl_FragColor=vec4(c, clamp(f*(1.15-r*.9),0.,.85)); }` } });
    yan.rotation.x = -Math.PI / 2; yan.position.set(P.cx, yz + 0.002, P.cz); yan.material.transparent = true; yan.material.depthWrite = false; yan.renderOrder = 2; sahne.add(yan);
  }
  const isik = [-7.5, 7.5].map(z => { const l = new THREE.PointLight(0xe6ecff, 26, 24, 1.7); l.position.set(P.cx, 3.15, P.cz + z); sahne.add(l); return l; });
  return { kumanda: new THREE.Vector3(kx, 1.4, kzz), telefonIsik(v) { ekran.material.emissiveIntensity = v ? 1 : 0.08; }, tav, isik, yan, guncelle(t, kam) { mats.forEach((m, i) => { m.emissiveIntensity = Math.floor(t * 3) % 3 === i ? 3.2 : 0.5; }); if (yan?.parent) yan.visible = !yan.userData.kapali && Math.hypot(kam.x - P.cx, kam.z - P.cz) < 30; } };
}
