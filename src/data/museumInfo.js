// Weekly closing days of famous museums, checked by web search. Days are JavaScript weekdays (0 = Sunday).
// Only what a source confirmed is listed. Re-check now and then and update CHECKED.
export const MUSEUM_CHECKED = 'Aralık 2026';

const louvre = { name: 'Louvre', closed: [2], note: 'Salı kapalı.', url: 'https://www.louvre.fr' };
const topkapi = { name: 'Topkapı Sarayı', closed: [2], note: 'Salı kapalı. Müzekart her bölümde geçmiyor (ör. Harem); gitmeden kontrol et.', url: 'https://www.millisaraylar.gov.tr' };
const met = { name: 'Metropolitan (MET)', closed: [3], note: 'Çarşamba kapalı.', url: 'https://www.metmuseum.org' };
const reina = { name: 'Reina Sofía', closed: [2], note: 'Salı kapalı.', url: 'https://www.museoreinasofia.es' };

export const MUSEUM_INFO = {
  'ank-anadolu-medeniyetleri': [{ name: 'Anadolu Medeniyetleri Müzesi', closed: [], note: 'Her gün açık. Müzekart geçerli. Bazı salonlar 2 Mart 2027’ye kadar bakımda.', url: 'https://muze.gov.tr/muze-detay?sectionId=AMM01&distId=AMM' }],
  'tr-gaziantep-zeugma': [{ name: 'Zeugma Mozaik Müzesi', closed: [], note: 'Her gün açık. Müzekart geçerli.', url: 'https://muze.gov.tr/muze-detay?sectionId=GZN01&distId=GZN' }],
  'tr-canakkale-troya-gelibolu': [{ name: 'Troya Müzesi ve Örenyeri', closed: [], note: 'Her gün açık. Müzekart geçerli.', url: 'https://muze.gov.tr/muze-detay?SectionId=TRO01&DistId=TRO' }],
  'tr-ist-2': [topkapi],
  'tr-istanbul-tarihi-yarimada': [topkapi],
  'tr-ist-12': [{ name: 'Dolmabahçe Sarayı', closed: [1], note: 'Pazartesi kapalı. Müzekart her bölümde geçmiyor; gitmeden kontrol et.', url: 'https://www.millisaraylar.gov.tr' }],
  'fra-paris-eiffel-louvre': [louvre],
  'wld-paris-louvre-montmartre': [louvre],
  'wld-amsterdam-jordaan': [
    { name: 'Rijksmuseum', closed: [], note: 'Her gün açık.', url: 'https://www.rijksmuseum.nl' },
    { name: 'Van Gogh Müzesi', closed: [], note: 'Her gün açık.', url: 'https://www.vangoghmuseum.nl' }
  ],
  'it-02': [{ name: 'Vatikan Müzeleri', closed: [0], note: 'Pazar kapalı; her ayın son pazarı açık ve ücretsiz (erken kapanır).', url: 'https://www.museivaticani.va' }],
  'es-01': [{ name: 'Prado', closed: [], note: 'Haftalık kapalı günü yok.', url: 'https://www.museodelprado.es' }, reina],
  'es-c-3': [reina],
  'de-03': [{ name: 'Pergamon Müzesi', closed: [], note: 'Yenileme için kapalı; 4 Haziran 2027’de kısmen açılacak (İştar Kapısı bölümü çok daha sonra).', url: 'https://www.smb.museum/en/museums-institutions/pergamonmuseum/plan-your-visit/' }],
  'wld-av-ingiltere-londra-stonehenge': [{ name: 'British Museum', closed: [], note: 'Her gün açık (24–26 Aralık hariç).', url: 'https://www.britishmuseum.org/visit' }],
  'wld-newyork-manhattan': [met],
  'us-02': [met],
  'us-c-2': [{ name: 'MoMA', closed: [], note: 'Haftalık kapalı günü yok.', url: 'https://www.moma.org' }],
  'fr-01': [{ name: 'Versay Sarayı', closed: [1], note: 'Pazartesi kapalı.', url: 'https://en.chateauversailles.fr' }],
  'go-rodin': [{ name: 'Rodin Müzesi', closed: [1], note: 'Pazartesi kapalı.', url: 'https://www.musee-rodin.fr' }],
  'go-picasso-barselona': [{ name: 'Picasso Müzesi', closed: [1], note: 'Pazartesi kapalı.', url: 'https://www.museupicasso.bcn.cat' }],
  'es-c-8': [{ name: 'Dalí Tiyatro-Müzesi', closed: [], note: 'Mevsime göre pazartesi kapalı olabiliyor (temmuz–ağustosta her gün açık); gitmeden kontrol et.', url: 'https://www.salvador-dali.org' }],
  'nl-07': [{ name: 'Mauritshuis', closed: [], note: 'Her gün açık; pazartesi 13.00’te açılır.', url: 'https://www.mauritshuis.nl/en/visit/plan-your-visit/prices-and-times/' }],
  'wld-av-rusya-stpetersburg-baykal': [{ name: 'Ermitaj', closed: [1], note: 'Pazartesi kapalı.', url: 'https://www.hermitagemuseum.org' }],
  'go-yasak-sehir': [{ name: 'Saray Müzesi (Yasak Şehir)', closed: [1], note: 'Pazartesi kapalı (resmi tatiller hariç). Bilet önceden alınıyor.', url: 'https://intl.dpm.org.cn/visit.html?l=en' }],
  'go-national-palace-taipei': [{ name: 'Ulusal Saray Müzesi', closed: [1], note: 'Genellikle pazartesi kapalı; bazı pazartesiler açılıyor.', url: 'https://www.npm.gov.tw' }],
  'jp-04': [{ name: 'Tokyo Ulusal Müzesi', closed: [1], note: 'Pazartesi kapalı (tatile denk gelirse ertesi gün kapalı).', url: 'https://www.tnm.jp' }],
  'mx-dp-1': [{ name: 'Ulusal Antropoloji Müzesi', closed: [1], note: 'Pazartesi kapalı.', url: 'https://mna.inah.gob.mx' }],
  'mx-dp-2': [{ name: 'Frida Kahlo Müzesi', closed: [1], note: 'Pazartesi kapalı.', url: 'https://www.museofridakahlo.org.mx' }]
};

// Names of the museums at this place that are closed on the given date
export function closedMuseumsOn(placeId, date) {
  if (!date) return [];
  return (MUSEUM_INFO[placeId] || []).filter((m) => m.closed.includes(date.getDay())).map((m) => m.name);
}
