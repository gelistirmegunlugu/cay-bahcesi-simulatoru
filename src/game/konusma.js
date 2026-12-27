// Karakterlerin sesli replikleri. Her replik public/sesler/soz/<kim><no>.mp3 dosyasıdır; aşağıdaki sıra dosya numarasıyla aynıdır.
export const REPLIK = {
  gise: ['Buyur evladım, iyi eğlenceler.', 'Al bakalım jetonunu.', 'Arabaları hor kullanma ha!', 'Paran bitti evlat. Önce elindeki jetonları harca, keyfine bak.', 'Paran kalmamış evlat. Çay servisine yardım et, harçlığını çıkar.', 'Bahçenin tadını çıkardın! 50 ₺ harçlık senden.', 'Gel evladım gel, jetonlar burada!', 'Hoş geldin evladım, hoş geldin!', 'Bizim zamanımızda jeton yirmi beş kuruştu.'],
  cocuk: ['Abi çekil, geçiyoruz!', 'Çekil çekil, frenim tutmuyor!', 'Yol ver abi, yol ver!', 'Abla bak, ben sürüyorum!', 'Yaşasın, daha hızlı!', 'Bir tur daha, ne olur!', 'Anne bana bak!', 'Sıra bende, sıra bende!', 'Baba, ben de çarpışan arabaya bineceğim!'],
  cayci: ['Semaverden doldur, isteyen masaya götür. Bahşiş senin.', 'Para yetişmedi be evlat.', 'Buyur, kaymaklı, çilekli, çikolatalı!', 'Jetonlar bitti mi evlat? Gel, gişeden bardakları al, çay dağıt. Bahşişinle yine jeton alırsın.', 'Çaylar taze, çaylar!', 'Tavşan kanı çay, yeni demlendi!', 'Dondurma var, dondurma!'],
  gorevli: ['Tur bitince akülü araba senin, ayırdım.', 'Tur bitince mini ATV senin, ayırdım.', 'Çocukları sırayla bindiriyorum ama boştakine sen de atla. Bir jeton yeter.', 'Ayırdım abi, tur bitince senin.', 'Sıraya geçelim çocuklar, sıraya!', 'Sıkı tutun, yavaş yavaş gidiyoruz!', 'Önüne bak aslanım, önüne!', 'Hadi bakalım, sıradaki gelsin!'],
  poligon: ['Helal olsun, 1 jeton hediye!', 'Fena değil, bir daha dene.', 'Tüfek biraz sola çekiyor galiba…', 'Gel abi gel, on atış bir jeton!', 'Balonları vuran hediyeyi kapar!', 'Nişancı yok mu, nişancı?'],
  havuz: ['Süren doldu, hadi dışarı!', 'Su balonu burada, gel gel!', 'Ayakkabıları çıkaralım, öyle girelim!', 'Düştün mü? Kalk kalk, devam!', 'Bir jetona suyun üstünde yürü!'],
  bey: ['Çaycı! 2 çay getir!', 'Çaycı! 3 çay getir!', 'Çaycı! 4 çay getir!', 'Usta, 2 çay daha!', 'Usta, 3 çay daha!', 'Usta, 4 çay daha!', 'Ellerine sağlık!', 'Tam tavşan kanı, helal olsun!', 'Oh, içimiz ısındı.', 'Bu çay biraz açık olmuş…', 'Demi zehir gibi evladım.', 'Paşa çayı mı bu?', 'Hava da ne güzel oldu bugün.', 'Çocukken babam bizi hep buraya getirirdi.', 'Şu semaverin çayı başka oluyor ya.'],
  hanim: ['Evladım, 2 çay alalım!', 'Evladım, 3 çay alalım!', 'Evladım, 4 çay alalım!', 'Bize 2 tavşan kanı!', 'Bize 3 tavşan kanı!', 'Bize 4 tavşan kanı!', 'Ellerine sağlık!', 'Tam tavşan kanı, helal olsun!', 'Oh, içimiz ısındı.', 'Bu çay biraz açık olmuş…', 'Demi zehir gibi evladım.', 'Paşa çayı mı bu?', 'Oğlum, çok uzaklaşma!', 'Bir çay daha içelim, sonra kalkarız.', 'Ay çok güldüm vallahi!'],
  kiz: ['Çekirdek var mı, çekirdek?', 'Şuraya bak, ne kadar tatlı!', 'Hadi bir fotoğraf çekilelim.', 'Valla ben de bineceğim o arabalara.', 'Akşam serin oluyor, hırkanı giy.'],
  adam: ['E, anlat bakalım, işler nasıl?', 'Bu sene üzüm bol olacak, bol.', 'Yok artık, olur mu öyle şey!', 'Maç kaç kaç bitti ya?', 'Hesaplar benden bugün, itiraz yok.'],
};
const uzak = (p, k) => Math.hypot(p.x - k.x, p.z - k.z), sec = (l) => l[Math.floor(Math.random() * l.length)];

export class Konusma {
  // kisiler: { ad: { yer: () => {x, y, z}, soz: () => [replik no], ara: [en az, en çok sn], menzil } } kendi kendine konuşanlar; masalar: () => aileler
  constructor(ses, kisiler, masalar) { Object.assign(this, { ses, kisiler, masalar, aktif: {}, son: {}, onemli: 0, masaT: 2 }); for (const k of Object.values(kisiler)) k.t = 1 + Math.random() * 4; }
  // Oyunun verdiği replik: aynı kişinin sözünü keser, bu sırada kimse laf atmaz. Süreyi döndürür (ses yoksa 0).
  soyle(kim, no, yer, o = {}) { this.aktif[kim]?.kes(); const s = this._cal(kim, no, yer, { hacim: 1, ...o }); if (s) this.onemli = Math.max(this.onemli, s + 0.5); return s; }
  _cal(kim, no, yer, o) { const h = this.ses.cal('soz_' + kim, { no, sabit: true, pos: yer, yakin: 3, dusus: 1.1, menzil: 30, ...o }); if (!h) return 0; this.aktif[kim] = { kal: h.sure, kes: h.kes }; this.son[kim] = no; return h.sure; }
  // aynı kişi aynı lafı iki kez üst üste etmez
  _laf(kim, l, yer, hacim) { if (this.aktif[kim]) return 0; const q = l.filter(n => n !== this.son[kim]); return this._cal(kim, sec(q.length ? q : l), yer, { hacim }); }
  guncelle(dt, kp) {
    for (const k in this.aktif) if ((this.aktif[k].kal -= dt) <= 0) delete this.aktif[k];
    if (this.onemli > 0) { this.onemli -= dt; return; } if (Object.keys(this.aktif).length > 1) return;
    for (const [kim, k] of Object.entries(this.kisiler)) { const y = k.yer(); if (!y || uzak(y, kp) > (k.menzil ?? 15)) { k.t = Math.min(k.t, 1.2); continue; } if ((k.t -= dt) > 0) continue; const l = k.soz(); if (l.length) this._laf(k.ses ?? kim, l, y, k.hacim ?? 0.8); k.t = k.ara[0] + Math.random() * (k.ara[1] - k.ara[0]); return; }
    if ((this.masaT -= dt) > 0) return; const a = sec(this.masalar().filter(a => a.durum !== 'yolda' && a.durum !== 'gidiyor' && uzak(a.masa, kp) < 12)); this.masaT = a ? 1.5 + Math.random() * 4 : 1; if (!a) return;
    const n = a.u.length, L = a.i % 2 ? [['bey', [12, 13, 14]], ['hanim', n > 2 ? [12, 13, 14] : [13, 14]]] : [['adam', [0, 1, 2, 3, 4]], ['kiz', [0, 1, 2, 3, 4]]]; if (n > 2) L.push(['cocuk', [6, 8]]);
    const j = Math.floor(Math.random() * L.length), p = a.u[j]?.k.grup.position; this._laf(L[j][0], L[j][1], { x: p?.x ?? a.masa.x, y: 1.15, z: p?.z ?? a.masa.z }, 0.75);
  }
}
