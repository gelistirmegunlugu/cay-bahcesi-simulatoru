// Ses motoru. Bütün sesler kayıttır (ElevenLabs), burada ses üretilmez.
// Kayıtlar public/sesler/liste.json içindedir: tek seferlik ses { "carpma": ["carpma1.mp3", "carpma2.mp3"] },
// döngü { "motor": { "dosya": ["motor1.mp3"], "sure": 3.05 } }. Döngü dosyasının iki ucunda 0,1 sn sarma payı vardır.
export class Ses {
  constructor() { this.b = {}; this.kapali = false; }
  // Dosyalar açılış ekranında iner ve çözülür; oyun başladığında hepsi hazırdır.
  async kur(ilerle) {
    this.sure = {}; const coz = new OfflineAudioContext(1, 1, 44100), liste = await fetch('./sesler/liste.json').then(r => r.json()).catch(() => ({})); let n = 0; const is = Object.entries(liste), top = is.reduce((t, [, v]) => t + (v.dosya || v).length, 0);
    // aynı anda en çok 8 dosya iner; hepsi birden istenince yavaş bilgisayarda bir kısmı düşüyordu. Düşen iki kez daha denenir
    let acik = 0; const kuyruk = [], birak = () => { acik--; kuyruk.shift()?.(); }, sirada = async (is) => { if (acik >= 8) await new Promise(r => kuyruk.push(r)); acik++; try { return await is(); } finally { birak(); } };
    const indir = async (f, kez = 2) => { try { const r = await fetch('./sesler/' + f); if (!r.ok) throw new Error(r.status); return await r.arrayBuffer(); } catch (e) { if (!kez) throw e; await new Promise(r => setTimeout(r, 400)); return indir(f, kez - 1); } };
    await Promise.all(is.map(async ([ad, v]) => { if (v.sure) this.sure[ad] = v.sure; const l = await Promise.all((v.dosya || v).map(f => sirada(() => indir(f)).then(b => coz.decodeAudioData(b)).catch(() => { console.warn('Ses yüklenemedi:', f); return null; }).finally(() => ilerle?.(++n / top)))); this.b[ad] = ad.startsWith('soz_') ? l : l.filter(Boolean); }));
  }
  async ac() { // kullanıcı tıklamasıyla
    if (this.c) { this.c.resume(); return; } const c = this.c = new AudioContext(); this.ana = c.createGain(); this.ana.gain.value = 0.9; const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 4; k.attack.value = 0.003; k.release.value = 0.16; this.ana.connect(k).connect(c.destination); this.arka = c.createGain(); this.arka.connect(this.ana); // replikler doğrudan ana kanala, geri kalan her şey arka kanala
  }
  dinle(kam) { if (!this.c) return; const l = this.c.listener, e = kam.matrixWorld.elements, s = (p, v) => { if (l[p]) l[p].value = v; }; if (l.positionX) { s('positionX', e[12]); s('positionY', e[13]); s('positionZ', e[14]); s('forwardX', -e[8]); s('forwardY', -e[9]); s('forwardZ', -e[10]); s('upX', e[4]); s('upY', e[5]); s('upZ', e[6]); } else { l.setPosition(e[12], e[13], e[14]); l.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]); } this.kp = [e[12], e[13], e[14]]; }
  _kay(ad, o, dongu) { const l = this.b[ad], cikis = ad.startsWith('soz_') ? this.ana : this.arka; if (!l?.length) return null; const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = l[o.no ?? Math.floor(Math.random() * l.length)]; if (!s.buffer) return null; s.loop = dongu; if (dongu && this.sure[ad]) { s.loopStart = 0.1; s.loopEnd = 0.1 + this.sure[ad]; } s.playbackRate.value = (o.hiz ?? 1) * (dongu || o.sabit ? 1 : 0.94 + Math.random() * 0.12); g.gain.value = o.hacim ?? 1; s.connect(g); let p = null; if (o.pos) { p = c.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = o.yakin ?? 2.2; p.rolloffFactor = o.dusus ?? 1.3; p.positionX.value = o.pos.x; p.positionY.value = o.pos.y; p.positionZ.value = o.pos.z; g.connect(p).connect(cikis); } else g.connect(cikis); return { s, g, p }; }
  // no: belirli kayıt, sabit: perde oynamaz, bekle: sn gecikme. { sure, kes } döner, çalmadıysa undefined.
  cal(ad, o = {}) { if (!this.c || this.kapali) return; if (o.pos && this.kp) { const d = Math.hypot(o.pos.x - this.kp[0], o.pos.z - this.kp[2]); if (d > (o.menzil ?? 45)) return; } const k = this._kay(ad, o, false); if (!k) return; const c = this.c, b = o.bekle ?? 0; k.s.start(c.currentTime + b, 0); return { sure: b + k.s.buffer.duration / k.s.playbackRate.value, kes(t = 0.03) { k.g.gain.setTargetAtTime(0, c.currentTime, t); k.s.stop(c.currentTime + t * 6); } }; }
  dongu(ad, o = {}) { if (!this.c) return null; const k = this._kay(ad, o, true); if (!k) return { hacim() {}, hiz() {}, konum() {}, dur() {} }; k.s.start(0, Math.random() * k.s.buffer.duration); const c = this.c; return { hacim(v, t = 0.08) { k.g.gain.setTargetAtTime(v, c.currentTime, t); }, hiz(v) { k.s.playbackRate.setTargetAtTime(v, c.currentTime, 0.06); }, konum(x, y, z) { if (k.p) { k.p.positionX.value = x; k.p.positionY.value = y; k.p.positionZ.value = z; } }, dur() { k.g.gain.setTargetAtTime(0, c.currentTime, 0.1); setTimeout(() => k.s.stop(), 600); } }; }
  // karşılıklı konuşma sürerken bahçenin sesi geri çekilir
  arkaKis(v) { this.arka?.gain.setTargetAtTime(v ? 0.3 : 1, this.c.currentTime, v ? 0.12 : 0.5); }
  sustur(v) { this.kapali = v; if (this.ana) this.ana.gain.setTargetAtTime(v ? 0 : 0.9, this.c.currentTime, 0.05); }
}
