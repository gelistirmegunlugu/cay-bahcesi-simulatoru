// Yakın plan insan ayrıntısını oyunu durdurmadan üreten işçi
import { insanGeo } from './insanGeo.js';
onmessage = ({ data: { no, o } }) => { const d = insanGeo(o, 1); postMessage({ no, d }, Object.values(d).map(a => a.buffer)); };
