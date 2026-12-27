// Kalite kademeleri tek yerde. A: seçili kademenin ayarları, dünya kurulmadan önce doldurulur
export const KADEME = {
  yuksek: { oran: 1.6, msaa: 4, golge: 4096, golgeR: 34, golgeAra: 1, yansima: 1024, parilti: true, cim: 20, cimYaprak: 7, cimUzak: 40, cimYakin: 15, lod: 1, aniso: 12, doku: 1 },
  orta: { oran: 1.25, msaa: 4, golge: 4096, golgeR: 34, golgeAra: 2, yansima: 512, parilti: true, cim: 11, cimYaprak: 5, cimUzak: 28, cimYakin: 11, lod: 0.8, aniso: 8, doku: 1 },
  dusuk: { oran: 1, msaa: 2, golge: 2048, golgeR: 26, golgeAra: 2, yansima: 0, parilti: false, cim: 4, cimYaprak: 5, cimUzak: 28, cimYakin: 8, lod: 0.6, aniso: 4, doku: 1 },
  // 2010 model bilgisayar: aynı sahne, aynı ışık; yumuşatma ve ince ayrıntı kısılır
  eski: { oran: 0.8, msaa: 0, golge: 1024, golgeR: 20, golgeAra: 3, yansima: 0, parilti: false, cim: 3, cimYaprak: 5, cimUzak: 22, cimYakin: 5, lod: 0.4, aniso: 2, doku: 0.5 },
};
export const SIRA = ['yuksek', 'orta', 'dusuk', 'eski'];
export const A = { ...KADEME.yuksek };
export const kademeSec = (k) => Object.assign(A, KADEME[k] || KADEME.yuksek, { ad: k });
