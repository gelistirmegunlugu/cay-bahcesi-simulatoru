// Karakterlerin sesli replikleri. Her replik public/sesler/soz/<kim><no>.mp3 dosyasıdır; aşağıdaki sıra dosya numarasıyla aynıdır.
export const REPLIK = {
  ben: ['Amca, ben de çarpışan arabalara binmek istiyorum ama param yok. Ne yapabilirim?', 'Aha, babağan ana!', 'Aha babağan ana, yine damladı!', 'Aha babağan ana, çam sakızı!', 'Dur bir ya, bir bakalım oraya.', 'Aha babağan ana! Çam sakızı damladı! Adamı dinlemedik, iyi mi ettik?', 'Afiyet olsun, şifa olsun!', 'Afiyet olsun! Bahşişi de unutmayalım ha!', 'Tavşan duymasın, afiyet olsun!', 'E, bu işin ustası benim artık!', 'Oh, afiyet bal şeker olsun!', 'Sizin içiniz ısındı, benim de cebim ısındı!', 'Açık değil o, manzara görünsün diye!', 'Demi parayla, suyu bedava!', 'İki şeker atın, bir şeyciği kalmaz!', 'Bu gece uyku yok size, afiyet olsun!', 'E, siz de paşa gibi oturuyorsunuz!', 'Paşalara layık çay, afiyet olsun!'],
  gise: ['Buyur evladım, iyi eğlenceler.', 'Al bakalım jetonunu.', 'Arabaları hor kullanma ha!', 'Paran bitti evlat. Önce elindeki jetonları harca, keyfine bak.', 'Paran kalmamış evlat. Çay servisine yardım et, harçlığını çıkar.', 'Bahçenin tadını çıkardın! 50 ₺ harçlık senden.', 'Gel evladım gel, jetonlar burada!', 'Hoş geldin evladım, hoş geldin!', 'Bizim zamanımızda jeton yirmi beş kuruştu.', 'Müşterilere çay dağıtırsan kazandığın paralarla jeton alabilirsin yeğenim.'],
  cocuk: ['Abi çekil, geçiyoruz!', 'Çekil çekil, frenim tutmuyor!', 'Yol ver abi, yol ver!', 'Abla bak, ben sürüyorum!', 'Yaşasın, daha hızlı!', 'Bir tur daha, ne olur!', 'Anne bana bak!', 'Sıra bende, sıra bende!', 'Baba, ben de çarpışan arabaya bineceğim!'],
  cayci: ['Semaverden doldur, isteyen masaya götür. Bahşiş senin.', 'Para yetişmedi be evlat.', 'Buyur, kaymaklı, çilekli, çikolatalı!', 'Jetonlar bitti mi evlat? Gel, gişeden bardakları al, çay dağıt. Bahşişinle yine jeton alırsın.', 'Çaylar taze, çaylar!', 'Tavşan kanı çay, yeni demlendi!', 'Dondurma var, dondurma!', 'Aman! Gişenin arkasındaki çam ağaçlarının altında dolaşma, çam sakızı damlar!'],
  gorevli: ['Tur bitince akülü araba senin, ayırdım.', 'Tur bitince mini ATV senin, ayırdım.', 'Çocukları sırayla bindiriyorum ama boştakine sen de atla. Bir jeton yeter.', 'Ayırdım abi, tur bitince senin.', 'Sıraya geçelim çocuklar, sıraya!', 'Sıkı tutun, yavaş yavaş gidiyoruz!', 'Önüne bak aslanım, önüne!', 'Hadi bakalım, sıradaki gelsin!'],
  poligon: ['Helal olsun, 1 jeton hediye!', 'Fena değil, bir daha dene.', 'Tüfek biraz sola çekiyor galiba…', 'Gel abi gel, on atış bir jeton!', 'Balonları vuran hediyeyi kapar!', 'Nişancı yok mu, nişancı?'],
  havuz: ['Süren doldu, hadi dışarı!', 'Su balonu burada, gel gel!', 'Ayakkabıları çıkaralım, öyle girelim!', 'Düştün mü? Kalk kalk, devam!', 'Bir jetona suyun üstünde yürü!'],
  bey: ['Çaycı! 2 çay getir!', 'Çaycı! 3 çay getir!', 'Çaycı! 4 çay getir!', 'Usta, 2 çay daha!', 'Usta, 3 çay daha!', 'Usta, 4 çay daha!', 'Ellerine sağlık!', 'Tam tavşan kanı, helal olsun!', 'Oh, içimiz ısındı.', 'Bu çay biraz açık olmuş…', 'Demi zehir gibi evladım.', 'Paşa çayı mı bu?', 'Hava da ne güzel oldu bugün.', 'Çocukken babam bizi hep buraya getirirdi.', 'Şu semaverin çayı başka oluyor ya.', 'Gelirler hanım, gelirler. Acelemiz mi var?', 'Akşama Tokat kebabı mı yapsak?', 'Bu çamların gölgesi gibisi yok.'],
  hanim: ['Evladım, 2 çay alalım!', 'Evladım, 3 çay alalım!', 'Evladım, 4 çay alalım!', 'Bize 2 tavşan kanı!', 'Bize 3 tavşan kanı!', 'Bize 4 tavşan kanı!', 'Ellerine sağlık!', 'Tam tavşan kanı, helal olsun!', 'Oh, içimiz ısındı.', 'Bu çay biraz açık olmuş…', 'Demi zehir gibi evladım.', 'Paşa çayı mı bu?', 'Oğlum, çok uzaklaşma!', 'Bir çay daha içelim, sonra kalkarız.', 'Ay çok güldüm vallahi!', 'Komşular da gelecekti, nerede kaldılar?', 'Yapalım da patlıcanları sen soy!', 'Şekeri uzatır mısın?'],
  kiz: ['Çekirdek var mı, çekirdek?', 'Şuraya bak, ne kadar tatlı!', 'Hadi bir fotoğraf çekilelim.', 'Valla ben de bineceğim o arabalara.', 'Akşam serin oluyor, hırkanı giy.', 'Sen çayı kaç şekerli içiyordun?', 'Çaydan sonra dondurma da alalım mı?', 'Burası hiç değişmemiş ya.'],
  adam: ['E, anlat bakalım, işler nasıl?', 'Bu sene üzüm bol olacak, bol.', 'Yok artık, olur mu öyle şey!', 'Maç kaç kaç bitti ya?', 'Hesaplar benden bugün, itiraz yok.', 'İki şekerli, unuttun mu?', 'Alalım tabii, benimki çilekli olsun.', 'Değişmesin de zaten, böyle güzel.'],
};
// Masanın çay yorumuna (bey ve hanim 6-11) oyuncunun cevapları: her yoruma iki laf, sırayla söylenir.
export const CEVAP = { 6: [6, 7], 7: [8, 9], 8: [10, 11], 9: [12, 13], 10: [14, 15], 11: [16, 17] };
// Masadaki sohbetler: tek laf ya da soru ve cevabı. İlk liste karı koca masaları, ikincisi gençler.
const tek = (kim, ...l) => l.map(n => [[kim, n]]), KOLTUK = { bey: 0, adam: 0, hanim: 1, kiz: 1, cocuk: 2 };
const SOHBET = [
  [...tek('bey', 12, 13, 14, 17), ...tek('hanim', 13, 14, 17), [['hanim', 15], ['bey', 15]], [['bey', 16], ['hanim', 16]]],
  [...tek('adam', 0, 1, 2, 3, 4), ...tek('kiz', 0, 1, 2, 3, 4), [['kiz', 5], ['adam', 5]], [['kiz', 6], ['adam', 6]], [['kiz', 7], ['adam', 7]]],
];
const uzak = (p, k) => Math.hypot(p.x - k.x, p.z - k.z), arasi = (a, b) => a + Math.random() * (b - a);

// Bahçenin sohbet düzeni: aynı anda tek kişi konuşur, her laftan sonra kısa bir nefes payı kalır.
// Sıra en uzun süredir susana gelir, kimse söylenmemiş lafı dururken eskisini tekrarlamaz; böylece ne üst üste biner ne de diner.
export class Konusma {
  // kisiler: { ad: { yer: () => {x, y, z}, soz: () => [replik no], ara: [en az, en çok sn], menzil } } kendi kendine konuşanlar; masalar: () => aileler
  constructor(ses, kisiler, masalar) { Object.assign(this, { ses, kisiler, masalar, aktif: null, saat: 0, son: {}, bekleyen: [], cevap: null, onemli: 0, ara: 2.5 }); for (const k of Object.values(kisiler)) Object.assign(k, { t: 0, son: -Math.random() * 60 }); }
  // Oyunun verdiği replik: konuşan varsa yumuşakça susar. hafif: önemli bir söz sürüyorsa hiç söylenmez. Süreyi döndürür (ses yoksa 0).
  soyle(kim, no, yer, o = {}) { if (o.hafif && this.onemli > 0) return 0; this.aktif?.kes(0.12); this.aktif = this.cevap = null; const s = this._cal(kim, no, yer, { hacim: 1, ...o }); if (s) this.onemli = s + 0.3; this.ara = Math.max(this.ara, s + arasi(1.5, 3)); return s; }
  // Acelesi olmayan replik: laf arasını bekler. gecerli() yanlışsa ya da omur (sn) dolduysa söylenmeden düşer.
  sirala(soyle, gecerli = () => true, omur = 20) { this.bekleyen.push({ soyle, gecerli, omur }); }
  _cal(kim, no, yer, o) { const h = this.ses.cal('soz_' + kim, { no, sabit: true, pos: yer, yakin: 3, dusus: 1.1, menzil: 30, ...o }); this.son[kim + no] = this.saat; if (!h) return 0; this.aktif = { kal: h.sure, kes: h.kes }; return h.sure; }
  // en eski söylenenlerin yarısından biri; ad: seçeneğin kayıt adı
  _sec(l, ad) { const q = l.map(v => [this.son[ad(v)] ?? -1 - Math.random(), v]).sort((a, b) => a[0] - b[0]); return q[Math.floor(Math.random() * Math.ceil(q.length / 2))][1]; }
  guncelle(dt, kp) {
    this.saat += dt; if (this.onemli > 0) this.onemli -= dt; if (this.aktif && (this.aktif.kal -= dt) <= 0) this.aktif = null;
    for (const b of this.bekleyen) b.omur -= dt; this.bekleyen = this.bekleyen.filter(b => b.omur > 0 && b.gecerli());
    if ((this.ara -= dt) > 0 || this.aktif) return;
    if (this.cevap) { const [kim, no, yer] = this.cevap; this.cevap = null; this.ara = this._cal(kim, no, yer, { hacim: 0.75 }) + arasi(2.5, 5.5); return; }
    if (this.bekleyen.length) return this.bekleyen.shift().soyle();
    const L = [], ekle = (s, d, menzil, f) => { if (d < menzil && (s.t ?? 0) <= this.saat) L.push({ s, f, puan: Math.min(90, this.saat - (s.son ?? -40)) * arasi(0.6, 1) / (1 + d / 10) }); };
    for (const [ad, k] of Object.entries(this.kisiler)) { const y = k.yer(), l = y && k.soz(), kim = k.ses ?? ad; if (l?.length) ekle(k, uzak(y, kp), k.menzil ?? 15, () => { k.t = this.saat + arasi(...k.ara); return this._cal(kim, this._sec(l, n => kim + n), y, { hacim: k.hacim ?? 0.8 }); }); }
    for (const a of this.masalar()) if (a.durum !== 'yolda' && a.durum !== 'gidiyor') { const s = a.sohbet ||= {}; ekle(s, uzak(a.masa, kp), 12, () => { s.t = this.saat + arasi(9, 16); return this._masa(a); }); }
    const b = L.sort((x, y) => y.puan - x.puan)[0]; if (!b) { this.ara = 0.6; return; } b.s.son = this.saat; const s = b.f(); this.ara = s + (this.cevap ? 0.3 : arasi(2, 5));
  }
  _masa(a) {
    const n = a.u.length, l = [...SOHBET[a.i % 2 ? 0 : 1]]; if (n > 2) l.push(...tek('cocuk', 6, 8)); if (n > 2 && a.i % 2) l.push(...tek('hanim', 12));
    const [ilk, cevap] = this._sec(l, ([[kim, no]]) => kim + no), yer = (kim) => { const p = a.u[KOLTUK[kim]]?.k.grup.position; return { x: p?.x ?? a.masa.x, y: 1.15, z: p?.z ?? a.masa.z }; };
    if (cevap) this.cevap = [...cevap, yer(cevap[0])]; return this._cal(...ilk, yer(ilk[0]), { hacim: 0.75 });
  }
}
