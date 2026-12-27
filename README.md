# Çay Bahçesi Simülatörü

Tokat'ta, çocukluğun geçtiği bir çay bahçesinin tarayıcıda gezilebilen 3B hâli. Three.js ve Vite ile yazıldı.

**Oyna:** https://gelistirmegunlugu.github.io/cay-bahcesi-simulatoru/

Klavye ve fare gerekir, telefonda oynanmaz.

## Eski bilgisayarlar

Oyun 2010 dolaylarının bilgisayarlarını da hedefler. **Görüntü: Otomatik** ilk açılışta işlemciyi ve ekran kartını tartıp kademe seçer (yüksek, orta, düşük, eski bilgisayar). Oyun yine de yavaş kalırsa ayarlar en az fark edilenden başlayarak kendiliğinden hafifler.

- Tarayıcı: Chrome 109, Firefox 115 ESR veya daha yenisi (ikisi de Windows 7'de çalışır). WebGL 2 ve donanım hızlandırma açık olmalı.
- Ekran kartı: DirectX 10.1 ve üstü. Daha eski kartlarda WebGL 2 olmadığı için oyun açılmaz, nedeni ekrana yazılır.
- Kademelerin ayarları `src/core/ayar.js`, tartma `src/core/donanim.js` içindedir. Denemek için adrese `?kalite=eski` eklenir.

## Çalıştırma

```bash
npm install
npm run dev
```

Oyun http://localhost:5188 adresinde açılır. Yayın sürümü için `npm run build` çalıştırın, çıktı `dist/` klasörüne gelir.

## Neler var

- **Harçlık:** cep boş başlar. Gişeci amcayla konuşunca çay görevi açılır, kazanılan parayla jeton alınır. Jeton 3 ₺, her oyun 1 jeton.
- **Kayıt:** oyun kendiliğinden kaydedilir (tarayıcıda). Menüde **Devam et** kaldığın yerden, **Yeni oyun** baştan başlatır.
- **Müşteriler:** başta iki masa doludur, diğer aileler arabayla sırayla gelir, çayını içip gider. Aynı anda en çok iki masa çay bekler.
- **FPS:** menüden kare hızı sınırlanır (30, 60, 120, 144), istenirse sayaç gösterilir.
- **Gişe:** jeton, çay bardakları, dondurma tezgâhı, açılan kapı.
- **Çarpışan arabalar:** elektrikli direk ve tel, sürtünürken ve çarparken kıvılcım, 2 yapay sürücü (0, 2, 6 veya 9 yapılabilir), 2 dakikalık seans. Boş arabalar dip köşede dizili durur ama çarpınca itilir. Çarpışma gerçekçidir: ortadan vurulan araba itilir, yandan veya arka köşeden vurulan araba savrulup döner. Disko topu yerinde ama çalışmıyor. Kumanda kabinindeki telefondan müzik açılır.
- **Havalı tüfek poligonu:** 10 atış, 7 ve üstü isabete 1 jeton hediye.
- **Su balonu:** balonun içinde suda yürüme, denge kaybedince düşme.
- **Mini ATV ve akülü araba:** patika kenarındaki durakta görevli, çocukları sırayla bindirir; patikada bir tur atarlar. Jetonla siz de sürebilirsiniz. Araç turdaysa görevliden isteyin, tur bitince ayırır.
- **Çay servisi:** semaverden dem ve su doldurma, masalara götürme, bahşiş. Çay isteyen müşterinin başında ışıklı nokta yanar. Müşteri çaya yorum yapınca siz de lafı yapıştırırsınız.
- **Çamlar:** altında dolaşırken çam sakızı damlar. İlk tepsiyi verip gişeye dönünce dondurmacı uyarır; merak edip gişenin arkasına yürürseniz sakız hemen damlar.
- **Vakit:** öğle, ikindi, akşam. Akşam olunca her masanın kendi lambası yanar.

## Tuşlar

| Tuş | İş |
| --- | --- |
| W A S D, fare | Yürü veya sür, etrafa bak |
| Shift | Koş; poligonda nefesini tut |
| E, F | Kullan |
| V | Arabada, ATV'de kamera |
| N | Arabada diğer sürücü sayısı |
| T | Vakti değiştir |
| M | Sesi kapat |
| P | Arabada telefondan müzik aç, kapat |

## Sesler

Efektler ve karakter replikleri [ElevenLabs](https://elevenlabs.io) ile üretilmiş kayıtlardır (ücretsiz plan: ticari olmayan kullanım, ElevenLabs adı anılarak). Yalnız çarpışan arabaların seans zili (`zil1.mp3`) gerçek bir zilin ölçülen tınılarından sentezlendi. `src/core/ses.js` yalnızca çalar, ses üretmez. Bir sesi değiştirmek için dosyayı `public/sesler/` klasörüne koyup `liste.json` içine yazın; birden çok dosya varsa her seferinde biri rastgele çalar, döngülerde `dosya` ve `sure` (sn) verilir:

```json
{ "carpma": ["carpma1.mp3", "carpma2.mp3"], "motor": { "dosya": ["motor1.mp3"], "sure": 3.05 } }
```

Replikler `public/sesler/soz/` içindedir; metinleri aynı sırayla `src/game/konusma.js` içindeki `REPLIK` listesindedir.

### Telefondaki şarkılar

Telefon açıkken `1`, `2`, `3` şarkı seçer, `L` sözleri açar. Şarkılar ve sözler oyunun içinde değildir: `src/core/telefon.js`, plak şirketlerinin YouTube'a yüklediği kayıtları gömülü oynatıcıda açar, sözler resmî videonun altyazısından gelir. Liste oradaki `SARKILAR` dizisidir. İnternet ister. YouTube kuralları gereği oynatıcı çalarken görünür kalmalı, en az 200×200 piksel olmalı, önüne bir şey gelmemeli ve sesi işlenmemelidir.

## Modeller

Modeller ve dokular kodla üretilir, indirilmiş model yoktur. `vitrin.html?m=masa` (veya `araba`, `mini`, `insan`, `tofas`, `poligon`, `semaver`, `tufek`) modelleri tek tek gösterir.
