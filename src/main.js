import * as THREE from 'three';
import { yaziTipleri } from './core/yazitipi.js';
import { A, KADEME, kademeSec } from './core/ayar.js';
import { otoKademe, webgl2Var } from './core/donanim.js';
import { malzemeKur, M } from './core/malzeme.js';
import { Ortam, VAKITLER } from './core/ortam.js';
import { Ses } from './core/ses.js';
import { Konusma, REPLIK, CEVAP } from './game/konusma.js';
import { Telefon } from './core/telefon.js';
import { clamp, lerp, rng } from './core/geo.js';
import * as Y from './world/layout.js';
import { cevreKur, CIT } from './world/cevre.js';
import { giseKur, semaverKur, masalarKur, poligonKur, havuzKur, otoparkKur } from './world/yapilar.js';
import { masaLambalari } from './world/masaLambasi.js';
import { pistKur } from './world/pist.js';
import { ornekGuncelle } from './core/ornek.js';
import { Insan, rastgeleInsan, insanLod, insanBekleyen } from './world/insan.js';
import { Kivilcim, Duman, Parca } from './game/efekt.js';
import { CarpisanAlan } from './game/carpisan.js';
import { SuBalonu, RB } from './game/suBalonu.js';
import { Poligon } from './game/poligon.js';
import { Misafirler } from './game/misafir.js';
import { MiniSurus } from './game/miniSurus.js';
import { CayIsareti } from './game/cayIsareti.js';
import { tepsi, dondurma } from './game/eldeki.js';

const $ = (id) => document.getElementById(id), bek = (ms = 0) => new Promise(r => setTimeout(r, ms));
const kayit = JSON.parse(localStorage.getItem('caybahcesi') || '{}'), q = new URLSearchParams(location.search);
const secim = q.get('kalite') || kayit.kalite || 'oto', vakit0 = q.get('vakit') || kayit.vakit || 'gunduz';
$('kalite').value = secim; $('vakit').value = vakit0;
const sakla = (o) => { Object.assign(kayit, o); localStorage.setItem('caybahcesi', JSON.stringify(kayit)); };
$('kalite').onchange = (e) => { sakla({ kalite: e.target.value }); location.reload(); };
let kayitli = kayit.oyun?.v === 1 ? kayit.oyun : null; // kaldığı yer; yoksa oyun baştan başlar
const yuzde = (v) => { $('basla').textContent = `Yükleniyor… %${Math.round(v * 100)}`; };

// ekran kartı oyunu açamıyorsa boş ekran yerine nedenini yaz
const acilmadi = (m) => { $('basla').textContent = 'Oyun açılamadı'; $('hata').hidden = false; $('hata').innerHTML = m; return new Promise(() => { }); };
if (!webgl2Var()) await acilmadi('Tarayıcın ya da ekran kartın WebGL 2 desteklemiyor. Önce tarayıcı ayarlarından <b>donanım hızlandırmayı</b> aç, ekran kartı sürücünü ve tarayıcını güncelle (Windows 7 için Chrome 109 veya Firefox 115 ESR). Olmazsa bu ekran kartı oyunu çalıştıramıyor demektir.');
// otomatik kalite: bilgisayar bir kez tartılır, sonuç saklanır. Oyun içinde yavaş kalırsa ayrıca hafifletilir
const SURUM = 1; if (secim === 'oto' && kayit.oto?.s !== SURUM) { await bek(30); const o = otoKademe(); sakla({ oto: { s: SURUM, k: o.kademe, adim: 0 } }); }
const kalite = secim === 'oto' ? kayit.oto.k : KADEME[secim] ? secim : 'yuksek'; kademeSec(kalite);
if (secim === 'oto') $('kalite').options[0].textContent = `Otomatik (${{ yuksek: 'yüksek', orta: 'orta', dusuk: 'düşük', eski: 'eski bilgisayar' }[kalite]})`;

// ---------- kurulum
await yaziTipleri(); yuzde(0.05); await bek(20); malzemeKur(); yuzde(0.2); await bek(20);
const ort = new Ortam($('sahne')), S = ort.sahne, kam = ort.kam, ses = new Ses(); ort.vakit(vakit0, true);
let carp = []; const cev = cevreKur(S, carp); yuzde(0.42); await bek(10);
const gise = giseKur(S, carp), sem = semaverKur(S, carp), masalar = masalarKur(S, carp); yuzde(0.5); await bek(10);
const pol = poligonKur(S, carp), hav = havuzKur(S, carp), park = otoparkKur(S, carp), pist = pistKur(S, carp); ort.yansimaKur(pist.yan); yuzde(0.6); await bek(10);
const kiv = new Kivilcim(S), dum = new Duman(S), par = new Parca(S);
const O = { mod: 'menu', para: Y.BASLANGIC_TL, cay: false, jeton: 0, x: -10.5, z: -12.5, y: 0, yaw: 2.98, pit: 0.02, vx: 0, vz: 0, elde: null, bob: 0, adim: 0, gor3: false, sakiz: 14, sakizN: 0, cevapN: {}, cam: 0, konusT: 0, tanis: false, diyalog: false, sonra: [] };
const T = {}; let nisan = false;
const alan = new CarpisanAlan(S, kiv, ses, { bitti: (icinde) => { if (icinde) konus('Seans bitti! <b>E</b> ile in, <b>F</b> ile bir jeton daha at.'); } });
const su = new SuBalonu(S, ses, dum); su.dustu = () => { konus('Hooop! Dengeni kaybettin.'); agiz.soyle('havuz', 3, KIM.havuz[1](), { bekle: 0.9 }); };
const ati = new Poligon(S, kam, pol, ses, par, dum, { vurdu: (n) => { if (n === 5) gorev('poligon'); }, bitti: (n) => { if (n >= 7) { O.jeton++; cuzdan(); ses.cal('bravo', { hacim: 0.7 }); } soyle('poligon', n >= 7 ? 0 : n >= 4 ? 1 : 2, { on: `10 atışta ${n} balon. ` }); cik(); } });
const mis = new Misafirler(S, masalar, park, ses, { istek: (a) => agiz.sirala(() => misafirDer(a, a.no), () => a.durum === 'istiyor' && O.mod === 'yuru' && !O.diyalog) }, kayitli?.masalar); mis.egzoz = (x, y, z, dt) => { if (Math.random() < dt * 14) dum.ekle(x, y, z, { vx: 0.1, vy: 0.25, vz: 0, r: [0.55, 0.55, 0.58], b0: 0.08, b1: 0.7, al: 0.13, o: 1.2 }); }; const isaret = new CayIsareti(S);
const mini = new MiniSurus(S, ses, dum, carp, { engel: miniEngel, carpti: (g, a) => { ses.cal('tahta', { pos: { x: a.x, y: 0.4, z: a.z }, hacim: Math.min(0.8, g * 0.2), hiz: 0.7 }); }, cekil: (a) => { if (O.mod !== 'yuru' || O.diyalog) return; const no = cekilN++ % 3, y = { x: a.x, y: 0.9, z: a.z }; if (O.konusT <= 0 || O.konusan === 'Çocuk') soyle('cocuk', no, { yer: y }); else agiz.soyle('cocuk', no, y, { hafif: true }); }, bindi: () => agiz.sirala(() => agiz.soyle('gorevli', 5 + bindiN++ % 2, KIM.gorevli[1](), { hacim: 0.8 }), () => Math.hypot(O.x - mini.gorevli.x, O.z - mini.gorevli.z) < 15, 5) }); mis.kacis = (x, z) => mini.hareketli(x, z); ort.geceDinle.push((g) => { mini.gece = g; }); yuzde(0.72); await bek(10);
// çalışanlar
const r0 = rng(404), kisi = (t, x, y, z, ry, o = {}) => { const k = new Insan({ ...rastgeleInsan(r0, t), ...o }); k.grup.position.set(x, y, z); k.grup.rotation.y = ry; S.add(k.grup); return k; };
const gorevli = kisi('erkek', gise.gorevli[0], gise.gorevli[1] + 0.5 - 0.85, gise.gorevli[2], Math.PI, { biyik: true, sapka: 0x3a3a3c, sac: 0x8a8782, ust: 0xe8e2d0, uzunKol: true, boy: 1 });
const cayci = kisi('erkek', ...gise.cayci, Math.PI, { biyik: true, sapka: 0, ust: 0xf4f4f0, uzunKol: false, boy: 1.02 });
const polci = kisi('erkek', Y.POLIGON.x0 + 0.75, 0, Y.POLIGON.z0 + 1.7, Math.PI - 0.5, { sapka: 0x5a4a38, ust: 0x7a8a5a, boy: 1 }), havci = kisi('erkek', 28.75, 0.8, -10.1, 0.3 + Math.PI, { sapka: 0, ust: 0x1f77d8, boy: 0.98 });
// kimin sesi nereden gelir; oyuncu yakındayken kendi kendine ne der
const agizda = (k) => () => ({ x: k.grup.position.x, y: k.grup.position.y + 1.5, z: k.grup.position.z }), turda = () => mini.a.filter(a => a.durum === 'tur');
const KIM = { ben: ['Sen'], gise: ['Gişeci amca', () => gise.pencere1], cayci: ['Çaycı', () => gise.pencere2], poligon: ['Poligoncu', agizda(polci)], havuz: ['Havuzcu', agizda(havci)], gorevli: ['Görevli', () => ({ x: mini.gorevli.x, y: 1.5, z: mini.gorevli.z })], cocuk: ['Çocuk'], bey: ['Misafir'], hanim: ['Misafir'] };
const agiz = new Konusma(ses, {
  gise: { yer: KIM.gise[1], soz: () => [6, 7, 8], ara: [9, 16] }, cayci: { yer: KIM.cayci[1], soz: () => [4, 5, 6], ara: [10, 17] },
  poligon: { yer: KIM.poligon[1], soz: () => O.mod === 'atis' ? [] : [3, 4, 5], ara: [9, 15] }, havuz: { yer: KIM.havuz[1], soz: () => O.mod === 'balon' ? [] : [1, 2, 4], ara: [9, 15] },
  gorevli: { yer: KIM.gorevli[1], soz: () => turda().length ? [5, 6] : [4, 7], ara: [10, 17] },
  binen: { ses: 'cocuk', yer: () => { const a = turda()[Math.floor(Math.random() * turda().length)]; return a && { x: a.x, y: 0.9, z: a.z }; }, soz: () => [3, 4, 5, 6], ara: [7, 13] },
  bekleyen: { ses: 'cocuk', yer: () => { const c = mini.sira.find(c => !c.bindi); return c && { x: c.x, y: 1, z: c.z }; }, soz: () => [5, 7, 8], ara: [12, 20], menzil: 10 },
}, () => mis.aile); let cekilN = 0, bindiN = 0;
const isiklar = [[gise.pencere1.x - 1.6, 2.5, 2.9, 0xfff0d8, 3.5, 16, 10], [-9, 3.7, -8.5, 0xffb468, 0, 34, 16], [-28, 3.6, -11, 0xffb468, 0, 40, 20], [24.8, 2.9, 3, 0xffd0a0, 2, 26, 15], [30.5, 3.4, -9.4, 0xffe2b8, 0, 34, 18], [-7.1, 2.7, -16.9, 0xffdca8, 0, 15, 11]].map(([x, y, z, c, g, n, d]) => { const l = new THREE.PointLight(c, g, d, 1.7); l.position.set(x, y, z); S.add(l); return { l, g, n }; });
ort.geceDinle.push((g) => { for (const i of isiklar) i.l.intensity = lerp(i.g, i.n, g); for (const m of cev.lamba) m.emissiveIntensity = 0.25 + g * 3.6; M.kure.emissiveIntensity = g * 2.4; pist.isik.forEach(l => { l.intensity = 24 + g * 12; }); if (gc) { gc.kus.hacim(0.0 + (1 - g) * 0); gc.circir.hacim(g > 0.6 ? 0.16 : 0); } }); ort.geceDinle.push(masaLambalari(S)); let gc = null; ort.uygula();
{ let a = 0, b = 0; const y = () => yuzde(0.72 + a * 0.12 + b * 0.16); await Promise.all([ses.kur((v) => { a = v; y(); }), ort.derle((v) => { b = v; y(); })]); } // sesler inerken gölgelendiriciler derlenir
if (secim === 'oto') while (ort.adim < (kayit.oto.adim || 0) && ort.hafiflet()); // önceki oturumda bulunan ayar
ort.r.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); sakla({ oto: { s: SURUM, k: 'eski', adim: 0 }, kalite: 'oto' }); O.mod = 'menu'; dur = true; $('menu').hidden = false; $('hud').hidden = true; acilmadi('Ekran kartı yanıt vermeyi bıraktı. Sayfayı yenile: oyun en hafif ayarla açılacak.'); });

// ---------- arayüz
const GOREV = { amca: 'Gişedeki amcayla konuş', cay: 'Bir masaya çay götür', jeton: 'Gişeden jeton al', araba: 'Çarpışan arabaya bin', poligon: 'Poligonda 5 balon patlat', balon: 'Balonla suda yürü', dondurma: 'Dondurma ye' }, tamam = new Set();
function gorevCiz() { $('gorev').replaceChildren(...Object.entries(GOREV).filter(([k]) => tamam.has(k) || k === 'amca' || (k === 'cay' ? O.cay : O.tanis)).map(([k, v]) => { const l = document.createElement('li'); l.textContent = v; if (tamam.has(k)) l.className = 'ok'; return l; })); }
function gorev(k) { if (tamam.has(k)) return; tamam.add(k); gorevCiz(); if (tamam.size === Object.keys(GOREV).length) setTimeout(() => { soyle('gise', 5, { yer: null }); O.para += 50; ses.cal('bravo', { hacim: 0.7 }); cuzdan(); }, 2500); }
// çay servisi gişeci amcayla konuşunca başlar; tepsiyi önceden alan erken başlatır
function cayBasla() { if (O.cay) return; O.cay = true; mis.cayBasla(); gorevCiz(); }
// oyun saatiyle sn sonra f
const sonra = (sn, f) => O.sonra.push({ sn, f });
// karşılıklı konuşma: bitene kadar arka sesler kısılır, pist zil çalmaz, gişede başka iş yapılmaz
function diyalog(v) { O.diyalog = v; ses.arkaKis(v); alan.konusma(v); }
// açılış: cep boş, derdini gişeci amcaya anlatır, amca çay servisini önerir
function tanis() {
  if (O.diyalog) return; diyalog(true);
  sonra(soyle('ben', 0) + 0.3, () => sonra(soyle('gise', 9) + 0.6, () => { diyalog(false); O.tanis = true; gorev('amca'); cayBasla(); gorevCiz(); konus('Sağdaki pencereden boş bardakları al, semaverden doldur, ışık yanan masaya götür.'); agiz.ara = O.konusT; }));
}
// çam sakızı sahnesi, oyunda bir kez. O.cam: 1 ilk tepsi verildi, 2 gişeye dönünce dondurmacı uyardı ve merak edildi, 3 sakız damladı
function camUyar() {
  diyalog(true); O.cam = 2;
  sonra(soyle('cayci', 7) + 0.3, () => sonra(soyle('ben', 4) + 0.5, () => { diyalog(false); konus('Gişenin arkasındaki çamların altına yürü.'); agiz.ara = O.konusT; }));
}
function konus(m, kim) { $('soz').innerHTML = (kim ? `<b>${kim}:</b> ` : '') + m; $('soz').classList.add('ac'); O.konusan = kim; O.konusT = 2.6 + m.length * 0.045; }
// sesli replik: yazısı ve kaydı birlikte, süresini döndürür. yer: null ise kulağının dibinden (uzaktan seslenen için), on/son: yalnız yazıda görünen ek
function soyle(kim, no, { yer = KIM[kim][1]?.(), on = '', son = '', bekle } = {}) { konus(on + REPLIK[kim][no] + son, KIM[kim][0]); const s = agiz.soyle(kim, no, yer, { bekle }); O.konusT = Math.max(O.konusT, s + 0.8); return s || 1.5 + REPLIK[kim][no].length * 0.05; }
function misafirDer(a, no, o = {}) { const p = a.u[a.kim === 'bey' ? 0 : 1].k.grup.position; return soyle(a.kim, no, { yer: { x: p.x, y: 1.15, z: p.z }, ...o }); }
// çay yorumu bitince (sn sonra) oyuncu lafı yapıştırır; araya başka söz girdiyse ya da masadan uzaklaştıysa susar
function cayCevap(a, no, sn) { sonra(sn + 0.4, () => { if (O.mod !== 'yuru' || O.diyalog || agiz.onemli > 0 || O.konusan !== KIM[a.kim][0] || Math.hypot(O.x - a.masa.x, O.z - a.masa.z) > 10) return; const n = O.cevapN[no] = (O.cevapN[no] ?? Math.floor(Math.random() * 2)) + 1; soyle('ben', CEVAP[no][n % 2]); }); }
function cuzdan() { $('para').textContent = Y.tl(O.para); $('jeton').textContent = O.jeton; }
const karart = async (f) => { $('karart').style.opacity = 1; await bek(230); f(); await bek(60); $('karart').style.opacity = 0; };
const jetonVar = () => { if (O.jeton > 0) { O.jeton--; cuzdan(); ses.cal('para', { hacim: 0.35, hiz: 1.3 }); return true; } konus(O.para >= Y.JETON_TL ? `Jetonun yok. Gişeden al, tanesi ${Y.JETON_TL} ₺.` : O.tanis ? `Jetonun yok. Çay dağıt, ${Y.JETON_TL} ₺ biriktirip gişeden al.` : 'Jetonun da paran da yok. Gişedeki amcayla konuş.'); ses.cal('tahta', { hacim: 0.3 }); return false; };
const TUS = { yuru: '', araba: '<kbd>W</kbd><kbd>S</kbd> gaz / geri<br><kbd>A</kbd><kbd>D</kbd> direksiyon<br><kbd>V</kbd>kamera <kbd>N</kbd>sürücüler<br><kbd>P</kbd>müzik <kbd>E</kbd>in', atis: 'Sol tık: ateş<br>Sağ tık: nişan al<br><kbd>Shift</kbd>nefesini tut<br><kbd>E</kbd>bırak', mini: '<kbd>W</kbd><kbd>S</kbd> gaz / fren, geri<br><kbd>A</kbd><kbd>D</kbd> direksiyon<br><kbd>V</kbd>kamera<br><kbd>E</kbd>in', balon: '<kbd>W A S D</kbd>yürü<br><kbd>Shift</kbd>koş (dengene dikkat)<br><kbd>E</kbd>çık', dem: '' };
let durumSon = ''; const durumYaz = (m) => { if (m !== durumSon) $('durum').innerHTML = durumSon = m; }; // yalnız değişince yazılır
const modGec = (m) => { O.mod = m; $('tus').innerHTML = TUS[m] || ''; $('nisan').style.display = m === 'atis' || ((m === 'araba' || m === 'mini') && O.gor3) ? 'none' : ''; $('ipucu').innerHTML = ''; O.ip = ''; durumYaz(''); if (O.elm) O.elm.visible = m === 'yuru'; };
function elde(t) { if (O.elm) kam.remove(O.elm); O.elde = t; O.elm = t === 'bos' ? tepsi(false) : t === 'dolu' ? tepsi(true) : t === 'dondurma' ? dondurma() : null; if (O.elm) kam.add(O.elm); }

// ---------- etkileşimler
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const telefon = new Telefon($('telefon'), { mesaj: (m) => konus(m), degisti: (v) => { pist.telefonIsik(telefon.acik); if (v !== undefined) ses.cal('tahta', { hacim: 0.25, hiz: 1.8 }); if (v && telefon.sira < 0) konus('Şarkı seç: <b>1</b>, <b>2</b> veya <b>3</b>.'); } });
function adaylar() {
  const L = [], e = (p, r, ...s) => L.push({ p, r, s });
  if (O.diyalog) { /* söz bitmeden gişede işlem yok */ } else if (!O.tanis) e(gise.pencere1, 2.1, ['E', 'Gişeci amcayla konuş', tanis]); else e(gise.pencere1, 2.1, ['E', `Jeton al (${Y.JETON_TL} ₺)`, () => { if (O.para < Y.JETON_TL) return soyle('gise', O.jeton ? 3 : 4); O.para -= Y.JETON_TL; O.jeton++; O.aldi = true; cuzdan(); ses.cal('para', { hacim: 0.7 }); gorev('jeton'); soyle('gise', O.jeton % 3); }]);
  const p2 = []; if (O.elde !== 'dolu' && O.elde !== 'bos') p2.push(['E', 'Boş bardakları al (çay servisi)', () => { cayBasla(); elde('bos'); ses.cal('bardak', { hacim: 0.6 }); setTimeout(() => ses.cal('bardak', { hacim: 0.4 }), 140); if (!O.tarif) { O.tarif = true; soyle('cayci', 0); } }]); else p2.push(['E', 'Tepsiyi geri ver', () => { elde(null); ses.cal('bardak', { hacim: 0.5 }); }]); if (!O.elde) p2.push(['F', `Dondurma al (${Y.tl(Y.DONDURMA_TL)})`, () => { if (O.para < Y.DONDURMA_TL) return soyle('cayci', 1); O.para -= Y.DONDURMA_TL; cuzdan(); O.yala = 0; elde('dondurma'); ses.cal('para', { hacim: 0.5 }); soyle('cayci', 2, { son: ' Yemek için sol tıkla.' }); }]); if (!O.diyalog) e(gise.pencere2, 2.2, ...p2);
  e(gise.kapi, 1.7, ['E', gise.kapiAcik() ? 'Kapıyı kapat' : 'Kapıyı aç', () => { gise.kapiDegis(); ses.cal('kapi', { pos: gise.kapi, hacim: 0.7 }); }]);
  if (O.elde === 'bos') e(sem.konum, 3.0, ['E', 'Çayları doldur', () => demBasla()]); else if (!O.elde) e(sem.konum, 2.6, ['E', 'Semaverin önünde ısın', () => konus(['Oooh, mis gibi çam odunu kokuyor.', 'Kazan fokur fokur kaynıyor.', 'Dibine kadar demlenmiş.'][Math.floor(Math.random() * 3)])]);
  const a = mis.isteyen(O.x, O.z); if (a) e(V3(a.masa.x, 0.9, a.masa.z), 2.8, ['E', O.elde === 'dolu' ? `${a.u.length} çay ver` : 'Çay istiyorlar (tepsi al, semaverden doldur)', () => { if (O.elde !== 'dolu') return misafirDer(a, a.no); const s = mis.servis(a, O.kal), b = (a.u.length + Math.round(O.kal * 3)) * Y.CAY_TL; O.para += b; cuzdan(); elde(null); ses.cal('para', { hacim: 0.6 }); gorev('cay'); O.cam ||= 1; cayCevap(a, s, misafirDer(a, s, { son: ` (+${Y.tl(b)})`, bekle: 0.5 })); }]);
  if (Y.icinde(Y.PIST, O.x, O.z, 0)) { const c = alan.enYakin(O.x, O.z); if (c) e(V3(c.x, 0.8, c.z), 2.4, ['E', 'Arabaya bin (1 jeton)', () => { if (jetonVar()) karart(() => { alan.bin(c); O.kyaw = 0; O.pit = -0.2; modGec('araba'); gorev('araba'); }); }]); }
  e(pist.kumanda, 1.7, ['E', `Diğer sürücüler: ${alan.surucu || 'yok'} (değiştir)`, () => surucu()], ['F', telefon.acik ? 'Telefonu kapat' : 'Telefondan müzik aç', () => telefon.degis()]);
  e(V3(pol.atici.x, 1.1, pol.atici.z), 2.1, ['E', 'Atış yap (1 jeton)', () => { if (jetonVar()) karart(() => { ati.basla(); O.x = pol.atici.x; O.z = pol.atici.z; O.yaw = Math.PI; O.pit = -0.01; modGec('atis'); }); }]);
  e(hav.binis, 2.4, ['E', 'Balona gir (1 jeton)', () => { if (jetonVar()) karart(() => { su.bin(); O.pit = -0.05; modGec('balon'); gorev('balon'); }); }]);
  const mn = mini.enYakin(O.x, O.z); if (mn) e(V3(mn.x, 0.6, mn.z), 1.9, ['E', `${mn.adE} bin (1 jeton)`, () => { if (jetonVar()) karart(() => { mini.bin(mn); O.kyaw = O.don = 0; O.pit = -0.22; O.k3 = null; modGec('mini'); }); }]);
  { const g = mini.gorevli, ds = mini.disarida(); e(V3(g.x, 1.2, g.z), 1.8, ...(ds.length ? ds.map((a, i) => [i ? 'F' : 'E', `${a.adI} iste`, () => { a.ayrildi = true; soyle('gorevli', a.i ? 0 : 1); }]) : [['E', 'Görevliyle konuş', () => soyle('gorevli', mini.a.some(a => a.durum === 'park') ? 2 : 3)]])); }
  for (const c of mis.arac) if (c.durum === 'park' && Math.hypot(c.m.position.x - O.x, c.m.position.z - O.z) < 2.9) e(c.m.position.clone().setY(0.9), 2.9, ['E', 'Kornaya bas', () => { ses.cal('korna', { pos: c.m.position, hacim: 0.8, yakin: 4 }); }]);
  let b = null, m = 1e9; const yon = V3(-Math.sin(O.yaw), 0, -Math.cos(O.yaw)); for (const k of L) { const dx = k.p.x - O.x, dz = k.p.z - O.z, d = Math.hypot(dx, dz); if (d > k.r) continue; const c = (dx * yon.x + dz * yon.z) / (d || 1); if (d > 0.7 && c < 0.35) continue; const s = d - c; if (s < m) { m = s; b = k; } } return b;
}
const surucu = () => karart(() => { const n = alan.surucuDegis(); konus(n ? `Pistte ${n} sürücü var.` : 'Pist sana ait, diğer sürücüler indi.'); ses.cal('tahta', { hacim: 0.4, hiz: 1.5 }); });
function cik() { karart(() => { const m = O.mod; if (m === 'araba') { const c = alan.in(); O.x = c.x + Math.cos(c.y) * 1.3; O.z = c.z - Math.sin(c.y) * 1.3; O.x = clamp(O.x, Y.PIST.ix0 + 0.4, Y.PIST.ix1 - 0.4); O.z = clamp(O.z, Y.PIST.iz0 + 0.4, Y.PIST.iz1 - 0.4); O.yaw = c.y + Math.PI; } if (m === 'mini') { const p = mini.in(); O.x = p.x; O.z = p.z; O.yaw = 0; } if (m === 'balon') { su.in(); O.x = 30; O.z = -10.3; O.yaw = 0; } if (m === 'atis') { ati.bitir(); O.z = pol.atici.z - 0.3; } O.vx = O.vz = 0; O.pit = 0; modGec('yuru'); }); }

// çay doldurma: önce dem, sonra su
const D = { a: 0, dem: 0, su: 0 }; function demBasla() { modGec('dem'); Object.assign(D, { a: 0, dem: 0, su: 0, akti: false, son: 0 }); $('dem').hidden = false; konus('<b>E</b> basılı tut: önce dem. Yeşil çizgide bırak.'); }
function demGun(dt) {
  const bas = T.KeyE || T.fare; if (!O.dk) { O.dk = ses.dongu('dokme', { hacim: 0 }); } if (!bas) D.haz = true; const ak = bas && D.haz && D.a < 2; O.dk?.hacim(ak ? 0.5 : 0, 0.03); O.dk?.hiz(0.8 + (D.dem + D.su) * 0.6); if (ak) { D.akti = true; if (D.a === 0) D.dem += dt * 0.17; else D.su += dt * 0.27; } else if (D.akti) { D.akti = false; D.haz = false; D.a++; if (D.a === 1) konus('Şimdi su. Dudak payını bırak.'); }
  const top = D.dem + D.su; if (top > 1 && D.a < 2) { D.a = 2; konus('Taştı! Elini yaktın.'); ses.cal('sicrama', { hacim: 0.3, hiz: 1.6 }); } if (D.a === 2) { D.a = 3; O.dk?.hacim(0); const k = clamp(1 - Math.abs(D.dem - 0.34) * 4.5), l = clamp(1 - Math.abs(top - 0.88) * 6); O.kal = top > 1 ? 0.25 : k * 0.65 + l * 0.35; if (top <= 1) konus(O.kal > 0.8 ? 'Tavşan kanı oldu! İsteyen masaya götür.' : D.dem > 0.45 ? 'Biraz koyu kaçtı ama gider.' : D.dem < 0.24 ? 'Paşa çayı gibi açık oldu.' : 'Fena değil. İsteyen masaya götür.'); ses.cal('karistir', { hacim: 0.6 }); setTimeout(() => { $('dem').hidden = true; elde('dolu'); modGec('yuru'); }, 1300); }
  const g = $('dem').getContext('2d'), W = 300, H = 420; g.clearRect(0, 0, W, H); const pr = (t) => { const P = [[0, 62], [0.06, 82], [0.2, 90], [0.36, 84], [0.52, 68], [0.64, 61], [0.72, 63], [0.86, 80], [1, 98]]; for (let i = 1; i < P.length; i++) if (t <= P[i][0]) { const [a, b] = [P[i - 1], P[i]], u = (t - a[0]) / (b[0] - a[0]); return lerp(a[1], b[1], u * u * (3 - 2 * u)); } return 98; }, yy = (t) => 385 - t * 330, sekil = (h) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40 * h; g.lineTo(150 + pr(t), yy(t)); } for (let i = 40; i >= 0; i--) { const t = i / 40 * h; g.lineTo(150 - pr(t), yy(t)); } g.closePath(); };
  const f = clamp(top), koy = top > 0 ? D.dem / top : 0; if (f > 0.005) { sekil(f); const k = clamp(koy / 0.42, 0, 1.6); g.fillStyle = `rgba(${lerp(226, 120, Math.min(1, k)) - Math.max(0, k - 1) * 70},${lerp(150, 18, Math.min(1, k))},${lerp(50, 8, Math.min(1, k))},.94)`; g.fill(); } if (ak) { g.strokeStyle = D.a === 0 ? '#5a0f06' : 'rgba(225,240,255,.9)'; g.lineWidth = 9; g.beginPath(); g.moveTo(150, 0); g.lineTo(150, yy(f)); g.stroke(); } sekil(1); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; g.stroke(); const ciz = (t) => { g.strokeStyle = '#4fe07a'; g.lineWidth = 4; g.beginPath(); g.moveTo(150 - pr(t) - 18, yy(t)); g.lineTo(150 + pr(t) + 18, yy(t)); g.stroke(); }; ciz(D.a === 0 ? 0.34 : 0.88);
}
// çam sakızı
function sakizDamla(no = [1, 3, 2][O.sakizN++ % 3]) { const e = $('sakiz'), n = 1 + Math.floor(Math.random() * 2); for (let i = 0; i < n; i++) { const w = 70 + Math.random() * 90, d = document.createElement('div'); d.innerHTML = `<svg width="${w}" height="${w * 1.7}" viewBox="0 0 60 100" style="left:${18 + Math.random() * 60}%;top:${4 + Math.random() * 34}%"><defs><radialGradient id="s${i}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff0b8" stop-opacity=".95"/><stop offset=".35" stop-color="#f0b04a" stop-opacity=".88"/><stop offset="1" stop-color="#a85a10" stop-opacity=".8"/></radialGradient></defs><path d="M30 4C44 3 57 14 55 31 54 44 43 46 42 56c-1 9 1 22-5 34-3 6-9 5-11-1-4-12 0-24-3-33C20 47 6 45 5 30 4 14 16 5 30 4z" fill="url(#s${i})"/><ellipse cx="21" cy="19" rx="7" ry="4.5" fill="#fff" opacity=".75" transform="rotate(-30 21 19)"/></svg>`; const s = d.firstChild; e.append(s); setTimeout(() => s.remove(), 8000); } ses.cal('damla', { hacim: 0.9 }); soyle('ben', no, { bekle: 0.3 }); }

// ---------- girdiler
addEventListener('keydown', (e) => { if (e.repeat) return; T[e.code] = true; if (O.mod === 'menu') return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyE' || e.code === 'KeyF') { if (O.mod === 'yuru') { const s = O.aday?.s.find(k => k[0] === e.code[3]); s?.[2](); } else if (O.mod === 'araba' && e.code === 'KeyF' && alan.durum === 'mola') { if (jetonVar()) alan.basla(); } else if (['araba', 'atis', 'balon', 'mini'].includes(O.mod) && e.code === 'KeyE') cik(); }
  if (e.code === 'KeyV' && (O.mod === 'araba' || O.mod === 'mini')) { O.gor3 = alan.gor3 = mini.gor3 = !O.gor3; $('nisan').style.display = O.gor3 ? 'none' : ''; } if (e.code === 'KeyN' && O.mod === 'araba') surucu(); if (e.code === 'KeyP' && (O.mod === 'araba' || telefon.acik)) telefon.degis(); if (telefon.acik && /^(Digit|Numpad)[1-3]$/.test(e.code)) telefon.sec(+e.code.at(-1) - 1); if (telefon.acik && e.code === 'KeyL') telefon.sozler(); if (e.code === 'KeyT') { const k = Object.keys(VAKITLER), n = k[(k.indexOf(ort.ad) + 1) % 3]; ort.vakit(n); sakla({ vakit: n }); konus(VAKITLER[n].ad); } if (e.code === 'KeyM') { ses.sustur(!ses.kapali); konus(ses.kapali ? 'Ses kapalı' : 'Ses açık'); } });
addEventListener('keyup', (e) => { T[e.code] = false; }); addEventListener('blur', () => { for (const k in T) T[k] = false; nisan = false; }); addEventListener('contextmenu', (e) => e.preventDefault());
const tv = ort.r.domElement; let suruk = false; const kilitli = () => document.pointerLockElement === tv; const kilitle = () => { try { tv.requestPointerLock()?.catch?.(() => { }); } catch { /* sürükleyerek bakılır */ } };
addEventListener('mousemove', (e) => { if (O.mod === 'menu' || !(kilitli() || suruk)) return; const h = 0.0022 * (O.mod === 'atis' ? (nisan ? 0.4 : 0.75) : 1); const dx = clamp(e.movementX, -160, 160), dy = clamp(e.movementY, -160, 160); if (O.mod === 'araba' || O.mod === 'mini') O.kyaw = clamp((O.kyaw || 0) - dx * h, -2.6, 2.6); else O.yaw -= dx * h; O.pit = clamp(O.pit - dy * h, -1.45, 1.45); if (O.mod === 'atis') { O.yaw = clamp(O.yaw, Math.PI - 0.55, Math.PI + 0.55); O.pit = clamp(O.pit, -0.35, 0.35); } });
tv.addEventListener('mousedown', (e) => { if (O.mod === 'menu') return; if (e.button === 2) nisan = true; if (e.button === 0) { T.fare = true; if (!kilitli()) { suruk = true; kilitle(); } if (O.mod === 'atis' && kilitli()) ati.ates(); if (O.mod === 'yuru' && O.elde === 'dondurma') yala(); } });
addEventListener('mouseup', (e) => { if (e.button === 2) nisan = false; if (e.button === 0) T.fare = suruk = false; });
document.addEventListener('pointerlockchange', () => { if (!kilitli() && O.mod !== 'menu' && !q.has('test')) menuAc(); });
function yala() { ses.cal('yala', { hacim: 0.8 }); O.yalaT = 1; O.yala++; const t = O.elm.userData.top, i = 2 - Math.floor((O.yala - 1) / 3); if (t[i]) { t[i].scale.multiplyScalar(0.8); if (O.yala % 3 === 0) t[i].visible = false; } if (O.yala >= 9) { gorev('dondurma'); konus('Dilim uyuştu ama değdi!'); setTimeout(() => elde(null), 500); } }
let onceki = 'yuru'; function menuAc() { onceki = O.mod; O.mod = 'menu'; kaydet(); $('menu').hidden = false; $('hud').hidden = true; $('basla').textContent = 'Devam et'; yeniGoster(); }
// ---------- kayıt: oyun sürerken birkaç saniyede bir, menü açılınca ve sayfa kapanırken saklanır
const SAKLANAN = ['para', 'jeton', 'cay', 'tanis', 'x', 'z', 'yaw', 'elde', 'kal', 'cam', 'sakizN', 'cevapN', 'tarif', 'aldi', 'hatir']; let silindi = false, kayitT = 0;
function kaydet() {
  if (!gc || silindi) return; const o = { v: 1, gorev: [...tamam], masalar: mis.kayit() }; for (const k of SAKLANAN) o[k] = O[k];
  const m = O.mod === 'menu' ? onceki : O.mod; if (m === 'araba' ? alan.durum === 'surus' : ['atis', 'balon', 'mini'].includes(m)) o.jeton++; // yarım kalan tur yanmasın
  sakla({ oyun: o });
}
function yukle(o) {
  for (const k of SAKLANAN) if (o[k] !== undefined && o[k] !== null) O[k] = o[k]; O.y = Y.zeminY(O.x, O.z); for (const k of o.gorev || []) if (GOREV[k]) tamam.add(k);
  if (O.elde) { O.yala = 0; elde(O.elde); } if (O.cay) mis.cayBasla(); gorevCiz(); cuzdan();
}
addEventListener('pagehide', kaydet);
// yeni oyun kaydı siler, o yüzden iki kez tıklanır
let eminT = 0; function yeniGoster() { clearTimeout(eminT); $('yeni').hidden = false; $('yeni').textContent = 'Yeni oyun'; $('yeni').dataset.emin = ''; }
$('yeni').onclick = () => {
  if (!$('yeni').dataset.emin) { $('yeni').dataset.emin = '1'; $('yeni').textContent = 'Kayıt silinsin mi?'; eminT = setTimeout(yeniGoster, 4000); return; }
  yeniGoster(); sakla({ oyun: null }); if (gc) { silindi = true; location.reload(); return; } // oyun başladıysa bahçe baştan yüklenir
  kayitli = null; mis.kur(); basla();
};
$('vakit').onchange = (e) => { sakla({ vakit: e.target.value }); ort.vakit(e.target.value); };
async function basla() {
  await ses.ac(); $('menu').hidden = true; $('hud').hidden = false; const m = onceki; O.mod = m; $('tus').innerHTML = TUS[m] || ''; kilitle(); if (gc) return; sesOrtam();
  if (kayitli) { yukle(kayitli); if (O.tanis) return konus('Kaldığın yerden devam ediyorsun.'); }
  konus('Çarpışan arabalara binmek istiyorsun ama cebinde hiç para yok. Gişedeki amcayla konuş: tam karşında, soldaki pencere.');
}
$('basla').onclick = basla;
function sesOrtam() { const b = ses.dongu.bind(ses), k = V3(0, 1, 0); gc = { ruz: b('ruzgar', { hacim: 0.13 }), kus: b('ruzgar', { hacim: 0 }), circir: b('circir', { hacim: ort.simdi.gece > 0.6 ? 0.16 : 0 }), sem: b('semaver', { pos: sem.konum, hacim: 0.9, yakin: 1.6 }), kal: b('kalabalik', { pos: V3(-27, 1.2, -13), hacim: 0.5, yakin: 6 }), kal2: b('kalabalik', { pos: V3(-6, 1.2, -25), hacim: 0.35, yakin: 5 }) }; void k; }

// ---------- döngü
const uz = V3(), hd = V3(), gozY = 1.62; let kusT = 2, oy = 0;
// yarıçaplı bir noktayı (yaya veya araç ucu) engelin dışına iter
function it(o, R, c) { if (c.acik) return; if (c.r) { const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz), m = c.r + R; if (d < m && d > 1e-4) { o.x = c.x + dx / d * m; o.z = c.z + dz / d * m; } } else { const px = clamp(o.x, c.x0, c.x1), pz = clamp(o.z, c.z0, c.z1), dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz); if (d < R) { if (d > 1e-5) { o.x = px + dx / d * R; o.z = pz + dz / d * R; } else { const a = [o.x - c.x0, c.x1 - o.x, o.z - c.z0, c.z1 - o.z], i = a.indexOf(Math.min(...a)); if (i === 0) o.x = c.x0 - R; if (i === 1) o.x = c.x1 + R; if (i === 2) o.z = c.z0 - R; if (i === 3) o.z = c.z1 + R; } } } }
// mini araçlar pistin, gişenin ve havuz basamağının üstüne çıkamaz
function miniEngel(p, R, a) { for (const l of [carp, mis.carp, [Y.PIST, Y.GISE, Y.HAVUZ_PLATFORM], mini.daireler(a), mini.cocukDaire(), mis.yayalar()]) for (const c of l) it(p, R, c); p.x = clamp(p.x, CIT.x0 + 0.5, CIT.x1 - 0.5); p.z = clamp(p.z, Y.KALDIRIM.z0 + 0.4, 19.3); }
function yuru(dt) {
  const f = (T.KeyW || T.ArrowUp ? 1 : 0) - (T.KeyS || T.ArrowDown ? 1 : 0), s = (T.KeyD || T.ArrowRight ? 1 : 0) - (T.KeyA || T.ArrowLeft ? 1 : 0), h = (T.ShiftLeft ? 4.6 : 2.5) * (O.elde === 'dolu' ? 0.75 : 1) / (Math.hypot(f, s) || 1), sn = Math.sin(O.yaw), cs = Math.cos(O.yaw), tx = (-sn * f + cs * s) * h, tz = (-cs * f - sn * s) * h, k = 1 - Math.exp(-dt * 11); O.vx += (tx - O.vx) * k; O.vz += (tz - O.vz) * k; O.x += O.vx * dt; O.z += O.vz * dt;
  const R = 0.27, md = mini.daireler();
  for (let i = 0; i < 2; i++) { for (const c of carp) it(O, R, c); for (const c of mis.carp) it(O, R, c); for (const c of md) it(O, R, c); for (const c of alan.a) for (const o of [0.4, -0.36]) it(O, R, { x: c.x + Math.sin(c.y) * o, z: c.z + Math.cos(c.y) * o, r: 0.56 }); }
  O.x = clamp(O.x, CIT.x0 + 0.4, CIT.x1 - 0.4); O.z = clamp(O.z, Y.KALDIRIM.z0 + 0.3, 19.4);
  const y = Y.zeminY(O.x, O.z); O.y += (y - O.y) * Math.min(1, dt * 13); const v = Math.hypot(O.vx, O.vz); O.adim += v * dt; if (v > 0.4) O.bob += v * dt * 2.05; if (O.adim > (v > 3.2 ? 1.05 : 0.72)) { O.adim = 0; const yer = Y.icinde(Y.PIST, O.x, O.z, 0.5) ? 'adimSac' : y > 0.05 ? 'adimAhsap' : Y.cimMi(O.x, O.z) ? 'adimCim' : 'adimParke'; ses.cal(yer, { hacim: v > 3.2 ? 0.42 : 0.25 }); if (O.elde === 'dolu' && Math.random() < 0.4) ses.cal('bardak', { hacim: 0.12 }); }
  // çam altında sakız
  const cam = [...Y.GISE_CAMLARI, Y.DEV_CAM].find(c => Math.hypot(O.x - c.x, O.z - c.z) < (c === Y.DEV_CAM ? 5.5 : 3.6)); if (cam) { const sahne = O.cam === 2 && cam !== Y.DEV_CAM; O.sakiz -= dt; if ((sahne || O.sakiz < 0) && !O.diyalog && agiz.onemli <= 0) { O.sakiz = 16 + Math.random() * 26; if (sahne) { O.cam = 3; sakizDamla(5); } else sakizDamla(); } } else if (O.sakiz > 5) O.sakiz = Math.max(4, O.sakiz - dt * 0.3);
  O.aday = adaylar(); const h2 = O.aday ? O.aday.s.map(a => `<kbd>${a[0]}</kbd>${a[1]}`).join('<br>') : ''; if (h2 !== O.ip) { O.ip = h2; $('ipucu').innerHTML = h2; }
}
function guncelle(dt) {
  const t = oy += dt, m = O.mod; let fov = 70; const giris = { ileri: 0, don: 0, x: 0, z: 0 };
  const W = T.KeyW || T.ArrowUp, Ss = T.KeyS || T.ArrowDown, A = T.KeyA || T.ArrowLeft, Dd = T.KeyD || T.ArrowRight;
  if (m === 'araba' || m === 'mini') { giris.ileri = (W ? 1 : 0) - (Ss ? 0.8 : 0); O.don = (O.don || 0) + (((A ? 1 : 0) - (Dd ? 1 : 0)) - (O.don || 0)) * Math.min(1, dt * 7); giris.don = O.don; } if (m === 'balon') { const f = (W ? 1 : 0) - (Ss ? 1 : 0), s = (Dd ? 1 : 0) - (A ? 1 : 0), n = Math.hypot(f, s) || 1; giris.x = (-Math.sin(O.yaw) * f + Math.cos(O.yaw) * s) / n; giris.z = (-Math.cos(O.yaw) * f - Math.sin(O.yaw) * s) / n; giris.hizli = T.ShiftLeft; }
  if (m === 'yuru') { yuru(dt); if (O.cam === 1 && !O.diyalog && agiz.onemli <= 0 && Y.icinde(Y.GISE, O.x, O.z, 2.8)) camUyar(); if (O.aldi && !O.hatir && !O.jeton && !O.elde && O.para < Y.JETON_TL && O.konusT <= 0) { O.hatir = true; soyle('cayci', 3, { yer: null }); } } if (m === 'dem') demGun(dt);
  const kp = kam.getWorldPosition(uz); alan.guncelle(dt, t, giris, kp); su.guncelle(dt, t, giris, kp); fov = ati.guncelle(dt, t, { nisan, tut: T.ShiftLeft }); mis.acik = m !== 'menu'; mis.guncelle(dt, t, kp); isaret.guncelle(t, mis.aile); mini.guncelle(dt, t, giris, { x: kp.x, z: kp.z, yaya: m === 'yuru' || m === 'dem', aile: mis.yayalar() }); kiv.guncelle(dt, Y.PIST.hZemin); dum.guncelle(dt); par.guncelle(dt); sem.guncelle(dt, t); gise.guncelle(dt, t); pist.guncelle(t, kp); cev.guncelle(kp); insanLod(kp); ornekGuncelle(kp);
  if (Math.random() < dt * 9) dum.ekle(sem.baca.x, sem.baca.y, sem.baca.z, { vx: 0.25, vy: 0.6 + Math.random() * 0.3, vz: 0.12, r: [0.62, 0.63, 0.66], b0: 0.25, b1: 1.9, al: 0.2, o: 3.6 }); if (Math.random() < dt * 6) dum.ekle(sem.buhar.x + (Math.random() - 0.5) * 0.9, sem.buhar.y, sem.buhar.z + (Math.random() - 0.5) * 0.9, { vy: 0.35, r: [0.95, 0.95, 0.97], b0: 0.06, b1: 0.45, al: 0.2, o: 1.4 });
  if (m !== 'menu' && O.elde === 'dolu' && Math.random() < dt * 7) { hd.set((Math.random() - 0.5) * 0.2, -0.2, -0.52).applyMatrix4(kam.matrixWorld); dum.ekle(hd.x, hd.y, hd.z, { vx: 0.02, vy: 0.16, vz: 0, r: [1, 1, 1], b0: 0.015, b1: 0.1, al: 0.16, o: 0.8 }); }
  for (const s of O.sonra) s.sn -= dt; const vakti = O.sonra.filter(s => s.sn <= 0); O.sonra = O.sonra.filter(s => s.sn > 0); for (const s of vakti) s.f();
  if (gc) agiz.guncelle(dt, kp);
  gorevli.otur(t, 0); gorevli.k.kolR.rotation.x = -0.9 + Math.sin(t * 0.8) * 0.12; for (const [k, x, z] of [[cayci, 0, 0], [polci, 0, 0], [havci, 0, 0]]) { k.dur(t); const g = k.grup, dx = O.x - g.position.x, dz = O.z - g.position.z; if (Math.hypot(dx, dz) < 6 && m !== 'menu') { let a = Math.atan2(dx, dz) - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); k.k.bas.rotation.y = clamp(a, -1.1, 1.1); } void x; void z; }
  // kamera
  kam.rotation.order = 'YXZ';
  if (m === 'menu' && !gc) { const a = t * 0.035 + 2.55; kam.position.set(-8 + Math.sin(a) * 17, 5.2, -8 + Math.cos(a) * 14); kam.lookAt(-5, 2.2, -4); }
  else if (alan.oyuncu) { const c = alan.oyuncu, s = Math.sin(c.y), k = Math.cos(c.y); if (O.gor3) { hd.set(c.x - s * 3.7, 2.35, c.z - k * 3.7); hd.x = clamp(hd.x, Y.PIST.x0 - 0.8, Y.PIST.x1 + 0.8); hd.z = clamp(hd.z, Y.PIST.z0 - 0.8, Y.PIST.z1 + 0.8); if (!O.k3) { O.k3 = hd.clone(); } O.k3.lerp(hd, 1 - Math.exp(-dt * 6)); kam.position.copy(O.k3); kam.lookAt(c.x + s * 0.8, 0.95, c.z + k * 0.8); } else { O.k3 = null; const e = 0.27; kam.position.set(c.x - s * e, Y.PIST.hZemin + 1.13, c.z - k * e); kam.rotation.set(O.pit, c.y + Math.PI + (O.kyaw || 0) + c.ws * 0.05, -c.ws * 0.02); } fov = 76; durumYaz(alan.durum === 'surus' ? sure(alan.sure) : 'Seans bitti<small>F: 1 jeton daha</small>'); }
  else if (mini.oyuncu) { const a = mini.oyuncu, s = Math.sin(a.y), k = Math.cos(a.y), v = Math.abs(a.v), kb = a.y + (O.kyaw || 0); if (O.gor3) { hd.set(a.x - Math.sin(kb) * 2.9, 1.75, a.z - Math.cos(kb) * 2.9); if (!O.k3) O.k3 = hd.clone(); O.k3.lerp(hd, 1 - Math.exp(-dt * 7)); kam.position.copy(O.k3); kam.lookAt(a.x + s * 0.9, 0.75, a.z + k * 0.9); } else { O.k3 = null; const ot = a.m.userData.otur; kam.position.set(a.x + s * (ot.z + 0.04), ot.y + 0.79 + a.sek + Math.sin(t * 31) * 0.0022 * Math.min(1, v / 3), a.z + k * (ot.z + 0.04)); kam.rotation.set(O.pit, kb + Math.PI, a.yat * 0.8); } O.x = a.x; O.z = a.z; fov = 74 + v * 0.8; durumYaz(`${Math.round(v * 3.6)} km/s<small>${a.ad}</small>`); }
  else if (su.oyuncu) { const b = su.oyuncu, d = b.dus > 0 ? Math.sin(clamp((1.9 - b.dus) / 1.9) * Math.PI) ** 0.6 : 0, w = b.hz || 0; kam.position.set(b.x, b.y - RB + lerp(1.52, 0.5, d) + Math.sin(t * 5) * 0.012 * w, b.z); kam.rotation.set(O.pit - d * 0.5 + b.denge * Math.sin(t * 3.1) * 0.05, O.yaw, d * 0.95 + b.denge * Math.sin(t * 2.3) * 0.13 + Math.sin(t * 1.6) * 0.012); fov = 78; durumYaz(`${sure(su.sure)}<small>Denge %${Math.round((1 - clamp(b.denge)) * 100)}</small>`); if (su.sure <= 0) { su.sure = 1e9; soyle('havuz', 0); cik(); } }
  else if (m === 'atis') { kam.position.set(O.x, 1.5, O.z); kam.rotation.set(O.pit + ati.sal.y + (ati.tep || 0) * 0.012, O.yaw + ati.sal.x, 0); durumYaz(`${ati.isabet} balon<small>${ati.mermi} saçma kaldı · nefes %${Math.round(ati.nefes * 100)}</small>`); }
  else { const b = Math.min(1, Math.hypot(O.vx, O.vz) / 2.5); kam.position.set(O.x + Math.cos(O.yaw) * Math.cos(O.bob * 0.5 * 2) * 0.012 * b, O.y + gozY + Math.sin(O.bob * 2) * 0.022 * b, O.z); kam.rotation.set(O.pit, O.yaw, 0); if (O.elm) { O.yalaT = (O.yalaT || 0) * Math.exp(-dt * 5); const p = O.elm.position, D0 = O.elde === 'dondurma'; if (D0) { p.set(0.17 - O.yalaT * 0.13, -0.22 + O.yalaT * 0.07 + Math.sin(O.bob * 2) * 0.006 * b, -0.42 + O.yalaT * 0.16); } else p.set(Math.cos(O.bob) * 0.006 * b, -0.3 + Math.sin(O.bob * 2) * 0.007 * b - Math.max(0, O.pit) * 0.15, -0.52); } }
  if (Math.abs(kam.fov - fov) > 0.05) { kam.fov += (fov - kam.fov) * Math.min(1, dt * 12); kam.updateProjectionMatrix(); }
  if (m !== 'menu' && (kayitT += dt) > 5) { kayitT = 0; kaydet(); }
  if (O.konusT > 0 && (O.konusT -= dt) <= 0) $('soz').classList.remove('ac');
  if (gc && (kusT -= dt) < 0) { kusT = 0.8 + Math.random() * 4; if (ort.simdi.gece < 0.6) { const a = Math.random() * 6.28, d = 6 + Math.random() * 16; ses.cal('kus', { pos: { x: kp.x + Math.cos(a) * d, y: 6, z: kp.z + Math.sin(a) * d }, hacim: 0.5, yakin: 5 }); } if (Math.random() < 0.3) { const l = mis.aile.filter(a => a.durum === 'iciyor'); if (l.length) { const a = l[Math.floor(Math.random() * l.length)]; ses.cal('karistir', { pos: { x: a.masa.x, y: 0.8, z: a.masa.z }, hacim: 0.5, yakin: 1.8, menzil: 14 }); } } }
  ort.guncelle(dt, kam.position); kam.updateMatrixWorld(); ses.dinle(kam); if (telefon.acik) { const d = Math.hypot(Math.max(Y.PIST.x0 - kp.x, 0, kp.x - Y.PIST.x1), Math.max(Y.PIST.z0 - kp.z, 0, kp.z - Y.PIST.z1)); telefon.hacim(ses.kapali ? 0 : 75 / (1 + (d / 9) ** 2)); } // pistten uzaklaştıkça kısılır
}
// ---------- kare hızı: sınır seçiliyse fazla kareler atlanır, sayaç isteyene görünür
let fps = +(kayit.fps ?? 0), hedef = 0, fpsT = 0, fpsN = 0; $('fps').value = fps; $('fps').onchange = (e) => { fps = +e.target.value; hedef = 0; sakla({ fps }); };
const fpsGoster = (v) => { $('sayac').hidden = !v; fpsT = fpsN = 0; }; $('fpsGoster').checked = !!kayit.fpsGoster; fpsGoster(kayit.fpsGoster); $('fpsGoster').onchange = (e) => { sakla({ fpsGoster: e.target.checked }); fpsGoster(e.target.checked); };
function kareSirasi(n) { if (fps) { if (n < hedef - 1) return false; hedef = Math.max(hedef + 1000 / fps, n); } fpsN++; if (n - fpsT > 500) { if (fpsT) $('sayac').textContent = `${Math.round(fpsN * 1000 / (n - fpsT))} FPS`; fpsT = n; fpsN = 0; } return true; }
const sure = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
// yavaş bilgisayarda kare uzun sürer: oyun saati ağır çekime düşmesin diye uzun kare iki üç adıma bölünür
let son = performance.now(), dur = false, sn = 0, kn = 0, isin = 0, bosluk = 0, oncekiF = 0; function kare(n) {
  requestAnimationFrame(kare); if (dur || !kareSirasi(n)) return; const ham = (n - son) / 1000, dt = Math.min(0.15, ham); son = n; if (dt <= 0) return; const k = Math.ceil(dt / 0.05); for (let i = 0; i < k; i++) guncelle(dt / k); ort.ciz();
  // iki saniyelik ortalama 37 karenin altındaysa ayar bir basamak hafifler; seçim otomatikse basamak sonraki açılışa saklanır
  if (document.hidden || q.has('test') || ham > 1) { sn = kn = 0; return; } sn += ham; kn++; if (sn > 2) { const f = kn / sn; sn = kn = 0; if (!isin++ || f >= Math.min(37, fps ? fps * 0.8 : 37)) { bosluk = 0; return; }
    bosluk = f < oncekiF * 1.04 ? bosluk + 1 : 0; oncekiF = f; if (bosluk > 3) return; // hafifletmek hızlandırmıyorsa (30 Hz ekran, pil tasarrufu) boşuna bozma
    let oldu = ort.hafiflet(); if (f < 18) oldu = ort.hafiflet() || oldu; if (oldu && secim === 'oto') sakla({ oto: { ...kayit.oto, adim: ort.adim } }); }
}
gorevCiz(); cuzdan(); $('basla').disabled = false; $('basla').textContent = kayitli ? 'Devam et' : 'Bahçeye gir'; if (kayitli) yeniGoster(); requestAnimationFrame(kare);
if (import.meta.env.DEV) window.oyun = { O, T, ort, mini, isaret, carp, telefon, alan, su, ati, mis, ses, agiz, soyle, kiv, M, kam, S, modGec, elde, sakizDamla, cik, adaylar, kos(sn, dt = 1 / 60) { dur = true; for (let i = 0; i < sn / dt; i++) guncelle(dt); ort.ciz(); }, devam() { dur = false; son = performance.now(); }, hazir: () => insanBekleyen() === 0, git(x, z, yaw, pit = 0) { Object.assign(O, { x, z, yaw, pit, vx: 0, vz: 0 }); O.y = Y.zeminY(x, z); } };
