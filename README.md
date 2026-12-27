# Çay Bahçesi Simülatörü

Tokat'ta, çocukluğun geçtiği bir çay bahçesinin tarayıcıda gezilebilen 3B hâli. Three.js ve Vite ile yazıldı.

**Oyna:** https://gelistirmegunlugu.github.io/cay-bahcesi-simulatoru/

Klavye ve fare gerekir, telefonda oynanmaz.

## Çalıştırma

```bash
npm install
npm run dev
```

Oyun http://localhost:5188 adresinde açılır. Yayın sürümü için `npm run build` çalıştırın, çıktı `dist/` klasörüne gelir.

## Neler var

- **Gişe:** jeton, çay bardakları, dondurma tezgâhı, açılan kapı, radyo.
- **Çarpışan arabalar:** elektrikli direk ve tel, sürtünürken ve çarparken kıvılcım, 0–9 arası yapay sürücü, 2 dakikalık seans. Disko topu yerinde ama çalışmıyor.
- **Havalı tüfek poligonu:** 10 atış, 7 ve üstü isabete 1 jeton hediye.
- **Su balonu:** balonun içinde suda yürüme, denge kaybedince düşme.
- **Çay servisi:** semaverden dem ve su doldurma, arabayla gelen ailelere götürme, bahşiş.
- **Çamlar:** altında dolaşırken çam sakızı damlar.
- **Vakit:** öğle, ikindi, gece.

## Tuşlar

| Tuş | İş |
| --- | --- |
| W A S D, fare | Yürü veya sür, etrafa bak |
| Shift | Koş; poligonda nefesini tut |
| E, F | Kullan |
| V | Arabada kamera |
| N | Arabada diğer sürücü sayısı |
| T | Vakti değiştir |
| M | Sesi kapat |

## Sesler

Bütün sesler `src/core/ses.js` içinde üretilir, kayıt dosyası yoktur. Gerçek kayıt kullanmak için dosyayı `public/sesler/` klasörüne koyup `liste.json` içine yazın:

```json
{ "carpma": ["carpma1.mp3", "carpma2.mp3"] }
```

## Modeller

Modeller ve dokular kodla üretilir, indirilmiş varlık yoktur. `vitrin.html?m=masa` (veya `araba`, `insan`, `tofas`, `poligon`, `semaver`, `tufek`) modelleri tek tek gösterir.
