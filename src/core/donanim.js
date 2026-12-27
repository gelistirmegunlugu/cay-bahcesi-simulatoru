// Bilgisayarı kısaca tartar: WebGL2 var mı, ekran kartı ve işlemci ne kadar hızlı
const yazilimsal = /swiftshader|llvmpipe|softpipe|basic render|software/i;

export function webgl2Var() {
  try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); if (!g) return false; g.getExtension('WEBGL_lose_context')?.loseContext(); return true; } catch { return false; }
}
// işlemci: sahnedeki türden kayan nokta işi, ms (2024 dizüstü ~16, 2010 çift çekirdek ~80 ve üstü)
function islemci() {
  let en = 1e9, s = 0; for (let k = 0; k < 4; k++) { const t = performance.now(); for (let i = 0; i < 4e5; i++) s += Math.sqrt(i * 0.37 + s % 3) * Math.sin(i * 0.01); en = Math.min(en, performance.now() - t); } return s === 0.5 ? 0 : en;
}
// ekran kartı: küçük bir yüzeyde bilinen miktarda piksel işi, ms
function ekranKarti() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('webgl2', { powerPreference: 'high-performance', antialias: false }); if (!g) return { ms: 1e9, ad: '' };
  const b = g.getExtension('WEBGL_debug_renderer_info'), ad = String(g.getParameter(b ? b.UNMASKED_RENDERER_WEBGL : g.RENDERER) || '');
  const gol = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, p = g.createProgram();
  g.attachShader(p, gol(g.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(v,0.,1.); }'));
  g.attachShader(p, gol(g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; out vec4 o; void main(){ vec4 a=vec4(gl_FragCoord.xy*.01,.3,.7); for(int i=0;i<160;i++){ a=a*a.yzwx*.7+vec4(.31,.17,.23,.41); a=sqrt(abs(a))*.9; } o=a; }'));
  g.linkProgram(p); g.useProgram(p); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); /* üst üste çizimler atlanmasın */ const px = new Uint8Array(4), ciz = (n) => { const t = performance.now(); for (let i = 0; i < n; i++) g.drawArrays(g.TRIANGLES, 0, 3); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - t; };
  ciz(1); let n = 2, ms = ciz(n); while (ms < 6 && n < 512) { n *= 4; ms = ciz(n); } ms = Math.min(ms, ciz(n)) / n; // bir çizimin süresi
  g.getExtension('WEBGL_lose_context')?.loseContext(); return { ms, ad };
}
export function otoKademe() {
  const cpu = islemci(), { ms, ad } = ekranKarti(), son = { cpu, gpu: ms, ad };
  if (yazilimsal.test(ad)) return { ...son, kademe: 'eski' };
  const g = ms > 1.1 ? 3 : ms > 0.42 ? 2 : ms > 0.22 ? 1 : 0, c = cpu > 70 ? 2 : cpu > 42 ? 1 : 0, bellek = navigator.deviceMemory && navigator.deviceMemory <= 2 ? 2 : 0;
  return { ...son, kademe: ['yuksek', 'orta', 'dusuk', 'eski'][Math.max(g, c, bellek)] };
}
