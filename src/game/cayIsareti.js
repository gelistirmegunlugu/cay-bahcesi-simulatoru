// Çay isteyen müşterilerin başının üstünde yanıp sönen ışıklı nokta
import * as THREE from 'three';

export class CayIsareti {
  constructor(sahne, n = 96) {
    this.n = n; this.p = new Float32Array(n * 3); this.f = new Float32Array(n); const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('faz', new THREE.BufferAttribute(this.f, 1)); g.setDrawRange(0, 0);
    this.u = { h: { value: 900 }, z: { value: 0 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: 'attribute float faz; varying float vF; uniform float h; void main(){ vF=faz; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(.42*h/-m.z, 15., 260.); }',
      // ortada parlak çekirdek, çevresinde hale ve dışa yayılan halka
      fragmentShader: 'varying float vF; uniform float z; void main(){ float r=length(gl_PointCoord-.5)*2., n=.5+.5*sin(z*4.6+vF), y=fract(z*.73+vF*.16); float c=smoothstep(.34,.24,r), i=smoothstep(.22,.0,r), h=pow(max(0.,1.-r),2.2)*(.35+.4*n), k=smoothstep(.07,.0,abs(r-mix(.32,.92,y)))*(1.-y)*.7; float a=clamp(max(c,h+k),0.,1.); vec3 b=mix(vec3(1.,.2,.02)*(1.5+n*.9), vec3(4.2,2.5,1.1)*(.8+n*.35), i); gl_FragColor=vec4(b,a); }' });
    const o = this.o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; sahne.add(o);
  }
  guncelle(t, aileler) {
    let i = 0; for (const a of aileler) if (a.durum === 'istiyor') for (const [j, q] of a.u.entries()) { if (i >= this.n) break; const g = q.k.grup.position; this.p.set([g.x + Math.sin(q.koltuk.ry) * 0.04, g.y + 1.78 * q.k.s + (q.k.cocuk ? 0.08 : 0) + 0.23 + Math.sin(t * 2.3 + a.i + j) * 0.02, g.z + Math.cos(q.koltuk.ry) * 0.04], i * 3); this.f[i++] = a.i * 1.7 + j * 0.5; }
    this.g.setDrawRange(0, i); this.g.attributes.position.needsUpdate = this.g.attributes.faz.needsUpdate = true; this.u.z.value = t; this.u.h.value = innerHeight * 0.9; this.adet = i;
  }
}
