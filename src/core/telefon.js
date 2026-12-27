// Pistteki telefon: şarkılar YouTube'un kendi gömülü oynatıcısından çalar, oyunda ses dosyası ve şarkı sözü yoktur.
// YouTube kuralları gereği oynatıcı çalarken hep görünür kalır, en az 200x200 pikseldir, önüne hiçbir şey gelmez ve sesi işlenmez;
// yalnızca oynatıcının kendi ses düzeyi değiştirilir. Telefon kapanınca çalma da durur.
// id: plak şirketinin yüklediği, yalnızca albüm kapağı gösteren kayıt. klip: altyazısı olan resmî video (sözler açılınca). oto: altyazıyı YouTube kendisi çıkarmış.
export const SARKILAR = [
  { ad: 'İltimas', kim: 'Gülşen, Murat Boz', id: 'qin_gtTcwgo', klip: 't4UdbmfIFAc' },
  { ad: 'Derine', kim: 'Murat Dalkılıç', id: 'RrOCuLWBfsE', klip: 'aaOn3kjHH_k', oto: true },
  { ad: 'Uzun Lafın Kısası', kim: 'Ozan Doğulu, Gülden, Bahadır Tatlıöz', id: 'a-UwWd10nhQ', klip: 'kqDKnbiK5j0', oto: true },
];

let api = null;
function apiYukle() { // yalnızca telefon ilk açıldığında indirilir
  return api ||= new Promise((ok, hata) => {
    if (window.YT?.Player) return ok(window.YT);
    const s = document.createElement('script'), bitir = (e) => { clearTimeout(t); s.remove(); api = null; hata(e); }, t = setTimeout(() => bitir(new Error('zaman aşımı')), 12000);
    window.onYouTubeIframeAPIReady = () => { clearTimeout(t); ok(window.YT); };
    s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => bitir(new Error('yüklenemedi')); document.head.append(s);
  });
}

export class Telefon {
  constructor(kok, olay = {}) {
    Object.assign(this, { kok, olay, acik: false, sira: -1, soz: false, o: null, hazir: false, v: 75, son: -1 }); this.ekran = kok.querySelector('.ekran');
    kok.querySelector('ol').append(...SARKILAR.map((s, i) => { const l = document.createElement('li'), b = document.createElement('button'), k = document.createElement('kbd'), a = document.createElement('b'), m = document.createElement('small'); k.textContent = i + 1; a.textContent = s.ad; m.textContent = s.kim; b.append(k, a, m); b.onclick = () => this.sec(i); l.append(b); return l; }));
    document.addEventListener('visibilitychange', () => { if (!this.acik || !this.hazir) return; if (document.hidden) { this.surdur = [1, 3].includes(this.o.getPlayerState()); this.o.pauseVideo(); } else if (this.surdur) this.o.playVideo(); });
    this._bosalt();
  }
  get calar() { return this.acik && this.sira >= 0; }
  get _id() { const s = SARKILAR[this.sira]; return this.soz ? s.klip : s.id; }
  degis() { if (this.acik) this.kapat(); else this.ac(); }
  ac() { if (this.acik) return; this._goster(true); if (this.hazir) { this.son = -1; this.hacim(this.v); this.o.playVideo(); } else apiYukle().catch(() => { }); }
  kapat() { if (!this.acik) return; if (this.hazir) this.o.pauseVideo(); this._goster(false); }
  sec(i) { if (!this.acik || !SARKILAR[i]) return; this.sira = i; this._ciz(); this._yukle(0); this.olay.degisti?.(); this.olay.mesaj?.(`<b>${SARKILAR[i].ad}</b> çalıyor.`); }
  sozler() { // aynı şarkının altyazılı resmî videosuna geçer ve geri döner
    if (!this.acik) return; this.soz = !this.soz; this._ciz(); if (this.sira < 0) return;
    this._yukle(this.hazir ? this.o.getCurrentTime() : 0); if (this.soz && SARKILAR[this.sira].oto) this.olay.mesaj?.('Bu sözleri YouTube kulaktan yazıyor, yanlış çıkabilir.');
  }
  _goster(v) { this.acik = v; this.kok.hidden = !v; document.body.classList.toggle('telefonlu', v); this.olay.degisti?.(v); }
  _ciz() { document.body.classList.toggle('sozlu', this.soz); this.kok.querySelectorAll('li').forEach((l, i) => l.classList.toggle('calan', i === this.sira)); }
  _bosalt() { this.o?.destroy(); this.o = null; this.hazir = false; this.sira = -1; this.ekran.textContent = 'Şarkı seç'; this._ciz(); }
  async _yukle(sn) {
    this.sn = sn; if (this.hazir) { this.son = -1; this.hacim(this.v); this.o.loadVideoById(this._id, sn); return; } if (this.o || this.bekle) return;
    let YT; this.bekle = true; try { YT = await apiYukle(); } catch { this._bosalt(); if (this.acik) { this._goster(false); this.olay.mesaj?.('Telefon çekmiyor, internet yok galiba.'); } return; } finally { this.bekle = false; }
    if (!this.calar) return this._bosalt();
    const yer = document.createElement('div'), ilk = this._id; this.ekran.replaceChildren(yer);
    this.o = new YT.Player(yer, {
      host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%', videoId: ilk,
      playerVars: { playsinline: 1, rel: 0, disablekb: 1, hl: 'tr', cc_load_policy: 1, cc_lang_pref: 'tr', origin: location.origin },
      events: {
        onReady: () => { this.hazir = true; if (!this.acik) return; if (this._id !== ilk) return this._yukle(this.sn); this.son = -1; this.hacim(this.v); this.o.playVideo(); },
        onStateChange: (e) => { if (e.data === 0 && this.acik) setTimeout(() => { if (this.sira + 1 < SARKILAR.length) this.sec(this.sira + 1); else { this._bosalt(); this.olay.degisti?.(); } }); },
        onApiChange: () => { if (this.o?.getOptions?.().includes('captions')) this.o.setOption('captions', 'fontSize', 2); }, // sözler okunaklı olsun
        onError: () => setTimeout(() => { this._bosalt(); this.olay.degisti?.(); this.olay.mesaj?.('Bu şarkı açılmadı, başkasını seç.'); }),
        onAutoplayBlocked: () => this.olay.mesaj?.('Tarayıcı otomatik çaldırmadı. <b>Esc</b> ile fareyi bırak, telefondaki oynat tuşuna bas.'),
      },
    });
  }
  hacim(v) { // 0-100
    this.v = v = Math.round(v); if (!this.hazir || !this.acik || v === this.son || (v && Math.abs(v - this.son) < 2)) return; this.son = v; this.o.setVolume(v);
  }
}
