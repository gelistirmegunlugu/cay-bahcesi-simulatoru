import '@fontsource/lobster/400.css';
import '@fontsource/rubik/400.css';
import '@fontsource/rubik/500.css';
import '@fontsource/rubik/600.css';
import '@fontsource/rubik/700.css';
export const yaziTipleri = () => Promise.all(['40px Lobster', '400 40px Rubik', '500 40px Rubik', '600 40px Rubik', '700 40px Rubik'].map(f => document.fonts.load(f, 'ÇayBahçesiŞşĞğİı₺'))).catch(() => { });
