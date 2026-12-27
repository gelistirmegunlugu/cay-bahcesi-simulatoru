// Görüntüleyici, gökyüzü, güneş, gündüz/ikindi/gece ve son işlem
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { zamanU } from './malzeme.js';

const C = (h) => new THREE.Color(h);
const V = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
export const VAKITLER = {
  gunduz: { ad: 'Öğle', gunes: V(-0.45, 0.8, 0.35), gRenk: C(0xfff3df), gGuc: 3.4, ust: C(0x2f6fc0), ufuk: C(0xbcd9ee), yer: C(0x7c7f70), sis: C(0xbcd3e2), sisK: 0.0042, amb: 0.75, gece: 0, poz: 0.92, bulut: 0.5 },
  ikindi: { ad: 'İkindi', gunes: V(-0.8, 0.4, -0.42), gRenk: C(0xffd09a), gGuc: 3.7, ust: C(0x3c74b4), ufuk: C(0xf0d9bc), yer: C(0x7d7663), sis: C(0xe2d2ba), sisK: 0.0048, amb: 0.72, gece: 0.25, poz: 0.95, bulut: 0.56 },
  gece: { ad: 'Akşam', gunes: V(-0.35, 0.62, -0.5), gRenk: C(0x8aa6e0), gGuc: 0.42, ust: C(0x070d20), ufuk: C(0x27304c), yer: C(0x0c1016), sis: C(0x141b2c), sisK: 0.008, amb: 0.6, gece: 1, poz: 1.12, bulut: 0.45 },
};

export class Ortam {
  constructor(kap, kalite) {
    this.kalite = kalite;
    const r = this.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.info.autoReset = false;
    kap.appendChild(r.domElement);
    this.sahne = new THREE.Scene(); this.sahne.fog = new THREE.FogExp2(0xffffff, 0.005);
    this.kam = new THREE.PerspectiveCamera(70, 1, 0.05, 900); this.kam.layers.enable(1); this.sahne.add(this.kam);
    this.gun = new THREE.DirectionalLight(0xffffff, 3); this.gun.castShadow = true;
    const sc = this.gun.shadow; sc.mapSize.setScalar(kalite === 'dusuk' ? 2048 : 4096); sc.bias = -0.0005; sc.normalBias = 0.05; sc.radius = 2.2;
    this.golgeR = kalite === 'dusuk' ? 26 : 34; Object.assign(sc.camera, { left: -this.golgeR, right: this.golgeR, top: this.golgeR, bottom: -this.golgeR, near: 1, far: 170 }); sc.camera.layers.enable(1);
    this.sahne.add(this.gun, this.gun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 0.4); this.sahne.add(this.hemi);
    this.gokU = { ust: { value: C(0) }, ufuk: { value: C(0) }, yer: { value: C(0) }, gunes: { value: V(0, 1, 0) }, gRenk: { value: C(0xffffff) }, gece: { value: 0 }, bulut: { value: 0.5 }, z: zamanU };
    const gm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: this.gokU,
      vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position,1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 ust,ufuk,yer,gunes,gRenk; uniform float gece,bulut,z;
      float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n(p); p=p*2.03+vec2(17.,9.); a*=.5; } return s; }
      void main(){ vec3 v=normalize(d); float y=v.y; float s=max(dot(v,gunes),0.);
        vec3 c=mix(ufuk,ust,pow(clamp(y,0.,1.),.52)); c=mix(c,yer,smoothstep(0.,-.12,y));
        c+=gRenk*(pow(s,6.)*.16+pow(s,90.)*.5)*(1.-gece*.8);
        if(y>0.){ vec2 u=v.xz/(y+.13)*1.05+vec2(z*.006,z*.002); u+=vec2(fbm(u*1.3+3.),fbm(u*1.3+8.))*.9; u=vec2(u.x*.75+u.y*.35,u.y*1.5-u.x*.4); float k=fbm(u); float k2=fbm(u+gunes.xz*.18); float a=smoothstep(1.-bulut,1.-bulut+.26,k)*smoothstep(.015,.2,y);
          vec3 b=mix(vec3(1.),mix(ufuk,ust,.45)*.8,smoothstep(.25,.85,k2)); b=mix(b*mix(vec3(1.),gRenk,.55)*1.12, mix(ufuk,ust,.3)*.9, smoothstep(.35,1.,gece)); c=mix(c,b,a*.88);
          float st=smoothstep(.35,1.,gece); if(st>0.){ vec2 g=vec2(atan(v.z,v.x)*90.,asin(y)*115.); vec2 gi=floor(g); float q=h(gi); float r=length(fract(g)-.5-(vec2(h(gi+3.),h(gi+7.))-.5)*.6); c+=st*(1.-a)*step(.965,q)*smoothstep(.13,.0,r)*(.45+.55*sin(z*2.+q*900.))*vec3(.9,.95,1.); } }
        float disk=mix(smoothstep(.9993,.9997,s)*22., smoothstep(.9988,.9991,s)*1.5, smoothstep(.4,1.,gece)); c+=gRenk*disk*step(0.,y);
        gl_FragColor=vec4(c,1.); }` });
    this.gok = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), gm); this.gok.frustumCulled = false; this.gok.renderOrder = -1000; this.sahne.add(this.gok);
    this.pmrem = new THREE.PMREMGenerator(r); this.envS = new THREE.Scene(); this.envS.add(new THREE.Mesh(this.gok.geometry, gm));
    this.durum = {}; this.geceDinle = [];
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: kalite === 'dusuk' ? 2 : 4 });
    this.comp = new EffectComposer(r, rt); this.comp.addPass(new RenderPass(this.sahne, this.kam));
    this.comp.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D tDiffuse; void main(){ vec4 c=texture2D(tDiffuse,u); float m=max(c.r,max(c.g,c.b)); c.rgb*=min(1.,5./max(m,.0001)); gl_FragColor=vec4(clamp(c.rgb,0.,5.),1.); }' })); // güneş parlamalarını sınırla
    if (kalite !== 'dusuk') { this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.22, 0.5, 1.7); this.comp.addPass(this.bloom); }
    this.comp.addPass(new OutputPass());
    this.son = new ShaderPass({ uniforms: { tDiffuse: { value: null }, z: zamanU, vin: { value: 0.32 }, sars: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; uniform float z,vin,sars; void main(){ vec2 c=u-.5; float r=dot(c,c); vec2 o=c*r*(.004+sars*.05); vec3 k=vec3(texture2D(tDiffuse,u+o).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-o).b);
        float l=dot(k,vec3(.3,.59,.11)); k=mix(vec3(l),k,1.07); k=mix(k,k*k*(3.-2.*k),.18); k*=1.-vin*r*1.5; float g=fract(sin(dot(gl_FragCoord.xy+fract(z)*61.,vec2(12.9898,78.233)))*43758.5453); k+=(g-.5)*.016; gl_FragColor=vec4(k,1.); }` });
    this.comp.addPass(this.son);
    this.oran = kalite === 'dusuk' ? 1 : kalite === 'orta' ? Math.min(devicePixelRatio, 1.25) : Math.min(devicePixelRatio, 1.6);
    this.boyut(); addEventListener('resize', () => this.boyut());
  }
  boyut() { const w = innerWidth || 1280, h = innerHeight || 720; this.kam.aspect = w / h; this.kam.updateProjectionMatrix(); this.r.setPixelRatio(this.oran); this.r.setSize(w, h); this.comp.setPixelRatio(this.oran); this.comp.setSize(w, h); }
  vakit(ad, hemen = false) {
    this.ad = ad; const h = VAKITLER[ad];
    if (hemen || !this.simdi) { this.simdi = klon(h); this.hedef = null; this.uygula(); this.cevre(); }
    else { this.bas = klon(this.simdi); this.hedef = h; this.t = 0; }
  }
  uygula() {
    const s = this.simdi, u = this.gokU; u.ust.value.copy(s.ust); u.ufuk.value.copy(s.ufuk); u.yer.value.copy(s.yer); u.gunes.value.copy(s.gunes); u.gRenk.value.copy(s.gRenk); u.gece.value = s.gece; u.bulut.value = s.bulut;
    this.gun.color.copy(s.gRenk); this.gun.intensity = s.gGuc; this.sahne.fog.color.copy(s.sis); this.sahne.fog.density = s.sisK; this.r.toneMappingExposure = s.poz; this.sahne.environmentIntensity = s.amb;
    this.hemi.color.copy(s.ufuk); this.hemi.groundColor.copy(s.yer); this.hemi.intensity = 0.35 + s.gece * 0.35;
    for (const f of this.geceDinle) f(s.gece);
  }
  cevre() { const e = this.pmrem.fromScene(this.envS, 0.02); this.env?.dispose(); this.env = e; this.sahne.environment = e.texture; }
  guncelle(dt, odak) {
    zamanU.value += dt;
    if (this.hedef) {
      this.t = Math.min(1, this.t + dt / 3.5); const k = this.t * this.t * (3 - 2 * this.t), a = this.bas, b = this.hedef, s = this.simdi;
      for (const q in b) { if (typeof b[q] === 'number') s[q] = a[q] + (b[q] - a[q]) * k; else if (b[q].isColor) s[q].copy(a[q]).lerp(b[q], k); else if (b[q].isVector3) s[q].copy(a[q]).lerp(b[q], k).normalize(); }
      this.uygula(); this.say = (this.say || 0) + 1; if (this.say % 20 === 0 || this.t >= 1) this.cevre(); if (this.t >= 1) this.hedef = null;
    }
    // gölge kamerası oyuncuyu texel adımlarıyla izler
    const d = this.simdi.gunes, st = this.golgeR * 2 / this.gun.shadow.mapSize.x * 8, p = this._p ||= new THREE.Vector3();
    this.kam.getWorldDirection(p); p.y = 0; p.normalize().multiplyScalar(this.golgeR * 0.45).add(odak);
    p.set(Math.round(p.x / st) * st, 0, Math.round(p.z / st) * st); this.gun.target.position.copy(p); this.gun.position.copy(p).addScaledVector(d, 80);
  }
  ciz() { this.r.info.reset(); this.comp.render(); }
}
const klon = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v?.clone ? v.clone() : v]));
