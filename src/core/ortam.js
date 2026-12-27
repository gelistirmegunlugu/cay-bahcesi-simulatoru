// Görüntüleyici, gökyüzü, güneş, gündüz/ikindi/gece ve son işlem
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { zamanU } from './malzeme.js';
import { A } from './ayar.js';

const C = (h) => new THREE.Color(h);
const V = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
export const VAKITLER = {
  gunduz: { ad: 'Öğle', gunes: V(-0.45, 0.8, 0.35), gRenk: C(0xfff3df), gGuc: 3.4, ust: C(0x2f6fc0), ufuk: C(0xbcd9ee), yer: C(0x7c7f70), sis: C(0xbcd3e2), sisK: 0.0042, amb: 0.75, gece: 0, poz: 0.92, bulut: 0.5 },
  ikindi: { ad: 'İkindi', gunes: V(-0.8, 0.4, -0.42), gRenk: C(0xffd09a), gGuc: 3.7, ust: C(0x3c74b4), ufuk: C(0xf0d9bc), yer: C(0x7d7663), sis: C(0xe2d2ba), sisK: 0.0048, amb: 0.72, gece: 0.25, poz: 0.95, bulut: 0.56 },
  gece: { ad: 'Akşam', gunes: V(-0.35, 0.62, -0.5), gRenk: C(0x8aa6e0), gGuc: 0.42, ust: C(0x070d20), ufuk: C(0x27304c), yer: C(0x0c1016), sis: C(0x141b2c), sisK: 0.008, amb: 0.6, gece: 1, poz: 1.12, bulut: 0.45 },
};

const TAM = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }'; // ekranı kaplayan üçgen
const KIS = 'vec3 kis(vec3 c){ float m=max(c.r,max(c.g,c.b)); return clamp(c*min(1.,5./max(m,.0001)),0.,5.); }'; // güneş parlamalarını sınırlar
const gurultu = 'float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }';

export class Ortam {
  constructor(kap) {
    const r = this.r = new THREE.WebGLRenderer({ antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
    r.info.autoReset = false; r.debug.checkShaderErrors = !!import.meta.env.DEV;
    kap.appendChild(r.domElement);
    this.sahne = new THREE.Scene(); this.sahne.fog = new THREE.FogExp2(0xffffff, 0.005);
    // katmanlar: 0 her yerde, 1 yansımada yok, 2 yalnız gölge, 3 yalnız yansıma
    this.kam = new THREE.PerspectiveCamera(70, 1, 0.05, 900); this.kam.layers.enable(1); this.sahne.add(this.kam);
    this.gun = new THREE.DirectionalLight(0xffffff, 3); this.gun.castShadow = true;
    const sc = this.gun.shadow; sc.mapSize.setScalar(Math.min(A.golge, r.capabilities.maxTextureSize)); sc.bias = -0.0005; sc.normalBias = A.golge < 2048 ? 0.07 : 0.05; sc.radius = 2.2;
    this.golgeR = A.golgeR; Object.assign(sc.camera, { left: -this.golgeR, right: this.golgeR, top: this.golgeR, bottom: -this.golgeR, near: 1, far: 170 }); sc.camera.layers.enable(1); sc.camera.layers.enable(2);
    this.sahne.add(this.gun, this.gun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 0.4); this.sahne.add(this.hemi);
    this.gokU = { ust: { value: C(0) }, ufuk: { value: C(0) }, yer: { value: C(0) }, gunes: { value: V(0, 1, 0) }, gRenk: { value: C(0xffffff) }, gece: { value: 0 }, bulut: { value: 0.5 }, z: zamanU, tG: { value: this.gurultuDoku() } };
    // gök en son çizilir: yalnızca boş kalan pikseller hesaplanır
    const gm = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.gokU,
      vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position,1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 ust,ufuk,yer,gunes,gRenk; uniform float gece,bulut,z; uniform sampler2D tG;
      ${gurultu}
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return textureLod(tG,(i+f+256.5)/512.,0.).r; }
      float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n(p); p=p*2.03+vec2(17.,9.); a*=.5; } return s; }
      void main(){ vec3 v=normalize(d); float y=v.y; float s=max(dot(v,gunes),0.);
        vec3 c=mix(ufuk,ust,pow(clamp(y,0.,1.),.52)); c=mix(c,yer,smoothstep(0.,-.12,y));
        c+=gRenk*(pow(s,6.)*.16+pow(s,90.)*.5)*(1.-gece*.8);
        if(y>0.){ vec2 u=v.xz/(y+.13)*1.05+vec2(z*.006,z*.002); u+=vec2(fbm(u*1.3+3.),fbm(u*1.3+8.))*.9; u=vec2(u.x*.75+u.y*.35,u.y*1.5-u.x*.4); float k=fbm(u); float k2=fbm(u+gunes.xz*.18); float a=smoothstep(1.-bulut,1.-bulut+.26,k)*smoothstep(.015,.2,y);
          vec3 b=mix(vec3(1.),mix(ufuk,ust,.45)*.8,smoothstep(.25,.85,k2)); b=mix(b*mix(vec3(1.),gRenk,.55)*1.12, mix(ufuk,ust,.3)*.9, smoothstep(.35,1.,gece)); c=mix(c,b,a*.88);
          float st=smoothstep(.35,1.,gece); if(st>0.){ vec2 g=vec2(atan(v.z,v.x)*90.,asin(y)*115.); vec2 gi=floor(g); float q=h(gi); float r=length(fract(g)-.5-(vec2(h(gi+3.),h(gi+7.))-.5)*.6); c+=st*(1.-a)*step(.965,q)*smoothstep(.13,.0,r)*(.45+.55*sin(z*2.+q*900.))*vec3(.9,.95,1.); } }
        float disk=mix(smoothstep(.9993,.9997,s)*22., smoothstep(.9988,.9991,s)*1.5, smoothstep(.4,1.,gece)); c+=gRenk*disk*step(0.,y);
        gl_FragColor=vec4(c,1.); }` });
    this.gok = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), gm); this.gok.frustumCulled = false; this.gok.renderOrder = 900; this.sahne.add(this.gok);
    const gm2 = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: this.gokU, vertexShader: gm.vertexShader, fragmentShader: gm.fragmentShader }); this.pmrem = new THREE.PMREMGenerator(r); this.envS = new THREE.Scene(); this.envS.add(new THREE.Mesh(this.gok.geometry, gm2));
    this.durum = {}; this.geceDinle = [];
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: A.msaa }); this.dq = new FullScreenQuad(null);
    if (A.parilti) this.bloom = this.parilti();
    // son geçiş: parıltı, ton eşleme ve renk düzeltme tek adımda
    this.son = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tS: { value: this.rt.texture }, tB: { value: this.bloom?.renderTargetsHorizontal[0].texture || null }, z: zamanU, vin: { value: 0.32 }, toneMappingExposure: { value: 1 }, buyuk: { value: 0 } }, defines: this.bloom ? { PARILTI: 1 } : {}, vertexShader: TAM,
      fragmentShader: `varying vec2 u; uniform sampler2D tS,tB; uniform float z,vin; ${KIS}
      #include <tonemapping_pars_fragment>
      vec3 al(vec2 p){ vec3 c=kis(texture2D(tS,p).rgb);
      #ifdef PARILTI
        c+=texture2D(tB,p).rgb;
      #endif
        c=ACESFilmicToneMapping(c); return mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308)))); }
      void main(){ vec2 c=u-.5; float r=dot(c,c);
      #ifdef PARILTI
        vec2 o=c*r*.004; vec3 k=vec3(al(u+o).r,al(u).g,al(u-o).b);
      #else
        vec3 k=al(u);
      #endif
        float l=dot(k,vec3(.3,.59,.11)); k=mix(vec3(l),k,1.07); k=mix(k,k*k*(3.-2.*k),.18); k*=1.-vin*r*1.5; float g=fract(sin(dot(gl_FragCoord.xy+fract(z)*61.,vec2(12.9898,78.233)))*43758.5453); k+=(g-.5)*.016; gl_FragColor=vec4(k,1.); }` });
    this.oran = Math.min(devicePixelRatio, A.oran); this.golgeAra = A.golgeAra; this.kareNo = 0; this.adim = 0;
    this.boyut(); addEventListener('resize', () => this.boyut());
  }
  // gök için gürültü tablosu: aynı karma işlevi bir kez hesaplanıp dokuda saklanır
  gurultuDoku() {
    const t = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }), q = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: TAM, fragmentShader: `${gurultu} void main(){ gl_FragColor=vec4(h(floor(gl_FragCoord.xy)-256.)); }` }));
    this.r.setRenderTarget(t); q.render(this.r); this.r.setRenderTarget(null); q.material.dispose(); q.dispose(); return t.texture;
  }
  // parlak yerlerin ışıması: three'nin bulanıklaştırma zinciri, sonucu ayrı dokuda kalır
  parilti() {
    const b = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.22, 0.5, 1.7); b.materialHighPassFilter.dispose();
    b.materialHighPassFilter = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, pb: { value: new THREE.Vector2() } }, vertexShader: TAM, fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; uniform vec2 pb; ${KIS}
      void main(){ vec3 t=vec3(0.); for(int i=0;i<4;i++) t+=kis(texture2D(tDiffuse,u+pb*(vec2(i&1,i>>1)-.5)).rgb); t*=.25; float v=dot(t,vec3(.2126,.7152,.0722)); gl_FragColor=vec4(t*smoothstep(1.7,1.71,v),1.); }` });
    b.materialHighPassFilter.depthTest = false; b.compositeMaterial.uniforms.bloomStrength.value = b.strength; b.compositeMaterial.uniforms.bloomRadius.value = b.radius; return b;
  }
  pariltiCiz() {
    const b = this.bloom, r = this.r, q = this.dq, X = UnrealBloomPass.BlurDirectionX, Y = UnrealBloomPass.BlurDirectionY, ciz = (m, t) => { q.material = m; r.setRenderTarget(t); q.render(r); };
    const y = b.materialHighPassFilter.uniforms; y.tDiffuse.value = this.rt.texture; y.pb.value.set(1 / this.rt.width, 1 / this.rt.height); ciz(b.materialHighPassFilter, b.renderTargetBright); let g = b.renderTargetBright;
    for (let i = 0; i < b.nMips; i++) { const m = b.separableBlurMaterials[i], u = m.uniforms; u.colorTexture.value = g.texture; u.direction.value = X; ciz(m, b.renderTargetsHorizontal[i]); u.colorTexture.value = b.renderTargetsHorizontal[i].texture; u.direction.value = Y; ciz(m, g = b.renderTargetsVertical[i]); }
    ciz(b.compositeMaterial, b.renderTargetsHorizontal[0]);
  }
  boyut() {
    const w = innerWidth || 1280, h = innerHeight || 720; this.kam.aspect = w / h; this.kam.updateProjectionMatrix(); this.r.setPixelRatio(this.oran); this.r.setSize(w, h);
    const { width, height } = this.r.domElement; this.rt.setSize(width, height); this.bloom?.setSize(width, height);
  }
  // Kare hızı düşük kalırsa sırayla vazgeçilenler: önce en az fark edilen. Doğru dönerse yapacak bir şey kalmıştır
  hafiflet() {
    const S = [() => { if (this.golgeAra > 1) return false; this.golgeAra = 2; }, () => this.kucult(0.85, 1), () => { if (!this.yan || this.yanAra) return false; this.yanAra = 2; }, () => { if (this.rt.samples < 3) return false; this.ornek(2); }, () => this.kucult(0.85, 0.8), () => { if (this.golgeAra > 2) return false; this.golgeAra = 3; },
      () => { if (!this.bloom) return false; this.bloom.dispose(); this.bloom = null; delete this.son.defines.PARILTI; this.son.needsUpdate = true; }, () => { if (!this.yan) return false; this.yan.userData.kapali = true; this.yan = null; }, () => { if (!this.rt.samples) return false; this.ornek(0); }, () => this.kucult(0.85, 0.65), () => this.kucult(0.85, 0.55), () => { if (this.golgeAra > 4) return false; this.golgeAra = 6; }, () => this.kucult(0.85, 0.45)];
    while (this.adim < S.length) if (S[this.adim++]() !== false) return true; return false;
  }
  // pist zemininin aynası: yalnız sade geometriyi görür, istenirse seyrek yenilenir
  yansimaKur(yan) { if (!yan) return; this.yan = yan; const c = yan.getReflectionCamera(this.kam); c.layers.set(0); c.layers.enable(3); const f = yan.onBeforeRender; let n = 0; yan.onBeforeRender = (...a) => { if (this.yanAra && n++ % this.yanAra) return; f.apply(yan, a); }; }
  kucult(k, en) { if (this.oran <= en + 0.01) return false; this.oran = Math.max(en, this.oran * k); if (this.oran > en + 0.01 && this.oran * k < en) this.oran = en; this.boyut(); }
  ornek(n) { this.rt.dispose(); this.rt.samples = n; }
  vakit(ad, hemen = false) {
    this.ad = ad; const h = VAKITLER[ad];
    if (hemen || !this.simdi) { this.simdi = klon(h); this.hedef = null; this.uygula(); this.cevre(); }
    else { this.bas = klon(this.simdi); this.hedef = h; this.t = 0; }
  }
  uygula() {
    const s = this.simdi, u = this.gokU; u.ust.value.copy(s.ust); u.ufuk.value.copy(s.ufuk); u.yer.value.copy(s.yer); u.gunes.value.copy(s.gunes); u.gRenk.value.copy(s.gRenk); u.gece.value = s.gece; u.bulut.value = s.bulut;
    this.gun.color.copy(s.gRenk); this.gun.intensity = s.gGuc; this.sahne.fog.color.copy(s.sis); this.sahne.fog.density = s.sisK; this.r.toneMappingExposure = this.son.uniforms.toneMappingExposure.value = s.poz; this.sahne.environmentIntensity = s.amb;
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
  // derleme de çizim de aynı hedefe yapılır; yoksa her gölgelendirici iki kez derlenir
  async derle(ilerleme) {
    const r = this.r; r.setRenderTarget(this.rt); const m = [...r.compile(this.sahne, this.kam)]; r.setRenderTarget(null); let son = performance.now();
    const paralel = r.extensions.has('KHR_parallel_shader_compile'); for (let i = 0; paralel && i < m.length;) { const p = r.properties.get(m[i]).currentProgram; if (!p || p.isReady()) { i++; if (performance.now() - son > 60) { ilerleme?.(i / m.length); await new Promise(q => setTimeout(q)); son = performance.now(); } } else { ilerleme?.(i / m.length); await new Promise(q => setTimeout(q, 15)); son = performance.now(); } }
  }
  ciz() {
    const r = this.r; r.info.reset(); if (this.kareNo++ % this.golgeAra === 0 || this.hedef) r.shadowMap.needsUpdate = true;
    r.setRenderTarget(this.rt); r.render(this.sahne, this.kam); if (this.bloom) this.pariltiCiz();
    this.dq.material = this.son; r.setRenderTarget(null); this.dq.render(r);
  }
}
const klon = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v?.clone ? v.clone() : v]));
