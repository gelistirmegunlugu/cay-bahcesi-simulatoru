import * as THREE from 'three';
import { tuval } from '../core/dokular.js';

export class Kivilcim { // direk tellerinden dökülen elektrik kıvılcımları (iz bırakan çizgiler)
  constructor(sahne, n = 1400) {
    this.n = n; this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.o = new Float32Array(n); this.m = new Float32Array(n); this.z = new Float32Array(n); this.i = 0; this.kalan = 0;
    this.pos = new Float32Array(n * 6); this.col = new Float32Array(n * 6); const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); l.frustumCulled = false; sahne.add(l);
    // yakındaki kıvılcımlar kalın görünsün diye nokta katmanı
    this.pp = new Float32Array(n * 3); this.pc = new Float32Array(n * 3); const q = this.q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); q.setAttribute('color', new THREE.BufferAttribute(this.pc, 3));
    const pt = new THREE.Points(q, new THREE.PointsMaterial({ size: 0.035, map: tuval(32, 32, (c) => { const r = c.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 32, 32); }), vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); pt.frustumCulled = false; sahne.add(pt);
    this.isik = [0, 1].map(() => { const s = new THREE.PointLight(0xaaccff, 0, 9, 1.8); sahne.add(s); return s; }); this.li = 0;
  }
  patlat(x, y, z, adet, guc = 1, vx = 0, vz = 0) {
    this.kalan = 1.6;
    for (let k = 0; k < adet; k++) { const i = this.i = (this.i + 1) % this.n, a = Math.random() * 6.283, h = Math.random() ** 0.6 * 2.6 * guc; this.p[i * 3] = x; this.p[i * 3 + 1] = y - 0.01; this.p[i * 3 + 2] = z; this.v[i * 3] = Math.cos(a) * h + vx * 0.4; this.v[i * 3 + 1] = (Math.random() * 1.6 - 1.4) * guc; this.v[i * 3 + 2] = Math.sin(a) * h + vz * 0.4; this.m[i] = this.o[i] = 0.25 + Math.random() * 0.75 * Math.min(1.3, guc); this.z[i] = Math.random(); }
    if (adet > 9) { const l = this.isik[this.li ^= 1]; l.position.set(x, y - 0.12, z); l.intensity = Math.min(40, adet * 0.55); }
  }
  guncelle(dt, zemin) {
    for (const l of this.isik) l.intensity *= Math.exp(-dt * 16);
    if (this.kalan <= 0) return; this.kalan -= dt; // sönmüş kıvılcım yokken köşeler yeniden yüklenmez
    const { p, v, o, m, pos, col, pp, pc } = this; for (let i = 0; i < this.n; i++) { const a = i * 3, b = i * 6; if (o[i] <= 0) { if (col[b] || pc[a]) { col.fill(0, b, b + 6); pc.fill(0, a, a + 3); } continue; } o[i] -= dt; v[a + 1] -= 9.8 * dt; const s = Math.exp(-dt * 1.1); v[a] *= s; v[a + 2] *= s; p[a] += v[a] * dt; p[a + 1] += v[a + 1] * dt; p[a + 2] += v[a + 2] * dt; if (p[a + 1] < zemin + 0.01 && v[a + 1] < 0) { p[a + 1] = zemin + 0.01; v[a + 1] *= -0.42; v[a] *= 0.6; v[a + 2] *= 0.6; }
      const q = Math.max(0, o[i] / m[i]), T = 0.022; for (let k = 0; k < 3; k++) { pos[b + k] = p[a + k]; pos[b + 3 + k] = p[a + k] - v[a + k] * T; pp[a + k] = p[a + k]; } const mavi = this.z[i] < 0.3, R = (mavi ? 2.2 : 4) * q, G = (mavi ? 3 : 2.6 * q + 0.3) * q, B = (mavi ? 4.5 : 1.3 * q * q) * q; col[b] = R; col[b + 1] = G; col[b + 2] = B; col[b + 3] = R * 0.2; col[b + 4] = G * 0.12; col[b + 5] = B * 0.1; pc[a] = R; pc[a + 1] = G; pc[a + 2] = B; }
    for (const g of [this.g, this.q]) { g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; }
  }
}
export class Duman { // baca dumanı + çay buharı + su sıçraması
  constructor(sahne, n = 260) {
    this.n = n; this.d = Array.from({ length: n }, () => ({ o: 0 })); this.i = 0; const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.a = new Float32Array(n * 4); this.s = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('renk', new THREE.BufferAttribute(this.a, 4)); g.setAttribute('boy', new THREE.BufferAttribute(this.s, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 900 } }, vertexShader: 'attribute vec4 renk; attribute float boy; varying vec4 c; uniform float h; void main(){ c=renk; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(boy*h/-m.z,700.); }', fragmentShader: 'varying vec4 c; void main(){ vec2 u=gl_PointCoord-.5; float r=length(u); float a=smoothstep(.5,.05,r); gl_FragColor=vec4(c.rgb,c.a*a*a); }' });
    const pt = new THREE.Points(g, m); pt.frustumCulled = false; pt.renderOrder = 5; sahne.add(pt); this.u = m.uniforms.h;
  }
  ekle(x, y, z, o = {}) { const q = this.d[this.i = (this.i + 1) % this.n]; Object.assign(q, { x, y, z, vx: 0.12, vy: 0.5, vz: 0.05, r: [0.75, 0.75, 0.78], b0: 0.15, b1: 0.9, al: 0.25, o: 2, g: 0 }, o); q.m = q.o; }
  guncelle(dt) { this.u.value = innerHeight * 0.9; this.d.forEach((q, i) => { if (q.o <= 0) { this.a[i * 4 + 3] = 0; return; } q.o -= dt; const t = 1 - q.o / q.m; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; this.p.set([q.x, q.y, q.z], i * 3); this.a.set([...q.r, q.al * Math.min(1, t * 6) * (1 - t)], i * 4); this.s[i] = q.b0 + (q.b1 - q.b0) * t; }); if (!this.d.some(q => q.o > 0) && !this.dolu) return; this.dolu = this.d.some(q => q.o > 0); const a = this.g.attributes; a.position.needsUpdate = a.renk.needsUpdate = a.boy.needsUpdate = true; }
}
export class Parca { // patlayan balon lastiği vb.
  constructor(sahne, n = 120) { this.n = n; this.i = 0; this.m = new THREE.InstancedMesh(new THREE.CircleGeometry(0.028, 5), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.4 }), n); this.m.frustumCulled = false; this.d = Array.from({ length: n }, () => ({ o: 0, p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), r: new THREE.Euler() })); this.c = new THREE.Color(); this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); for (let i = 0; i < n; i++) { this.m.setColorAt(i, this.c.set(0xffffff)); this.m.setMatrixAt(i, this.m4.makeScale(0, 0, 0)); } sahne.add(this.m); }
  patlat(p, renk, k = 14) { for (let i = 0; i < k; i++) { const j = this.i = (this.i + 1) % this.n, q = this.d[j]; q.o = 1.6; q.p.copy(p); q.v.set(Math.random() - 0.5, Math.random() - 0.3, -Math.random() * 0.8).multiplyScalar(5); this.m.setColorAt(j, this.c.set(renk)); } this.m.instanceColor.needsUpdate = true; }
  guncelle(dt) { let d = false; this.d.forEach((q, i) => { if (q.o <= 0) return; d = true; q.o -= dt; q.v.multiplyScalar(Math.exp(-dt * 3)); q.v.y -= 6 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < 0.02) { q.p.y = 0.02; q.v.set(0, 0, 0); } q.r.x += dt * 9; q.r.y += dt * 7; const s = q.o > 0 ? 1 : 0; this.m.setMatrixAt(i, this.m4.compose(q.p, this.q.setFromEuler(q.r), this.s.set(s, s, s))); }); if (d) this.m.instanceMatrix.needsUpdate = true; }
}
