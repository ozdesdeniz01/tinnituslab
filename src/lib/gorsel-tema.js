// Paylaşım görsellerinin ölçüleri ve renkleri. Hem görsel üretiminde hem de paylaşım penceresinde kullanılır.
export const BICIMLER = {
  gonderi: { ad: 'Gönderi', en: 1080, boy: 1350 },
  hikaye: { ad: 'Hikâye', en: 1080, boy: 1920 },
  kare: { ad: 'Kare', en: 1080, boy: 1080 },
  og: { ad: 'Bağlantı önizlemesi', en: 1200, boy: 630 },
};

export const TEMALAR = {
  gece: {
    ad: 'Gece',
    zemin: ['#110d29', '#1d1745', '#33277a'],
    isik: [['#7a55e0', 0.42, 0.1, 0.22], ['#b0479f', 0.3, 0.98, 0.45], ['#5746c7', 0.3, 0.5, 1]],
    yazi: '#ffffff', soluk: '#cbc5e8', etiket: ['#ffffff', 0.12, '#f9dcea'], cizgi: ['#8f80ff', '#f3a9d3', '#ffb876'],
    diken: ['#a75fd8', '#f0579f', '#ffb27a'], kure: ['#6a3fa8', '#241a52'], ay: '#ffeccd', yildiz: '#dcd6ff',
    logo: ['#ffffff', '#f7b27a', '#ffffff', '#f7ab6b'], ayrac: 0.18,
  },
  gunduz: {
    ad: 'Gündüz',
    zemin: ['#fbfaff', '#f5f1fd', '#fdf1ea'],
    isik: [['#c9bcf8', 0.75, 0.05, 0.12], ['#f8c9e0', 0.7, 0.98, 0.55], ['#fdd9b4', 0.75, 0.75, 0.05]],
    yazi: '#1e1a3a', soluk: '#55506f', etiket: ['#5746c7', 0.11, '#43349f'], cizgi: ['#5746c7', '#c14f9f', '#f2994a'],
    diken: ['#8a5ad8', '#d6569b', '#f2994a'], kure: ['#f3d9ec', '#b9a7ee'], ay: '#5746c7', yildiz: '#8a7be0',
    logo: ['#1e1a3a', '#6a57dc', '#1e1a3a', '#5746c7'], ayrac: 0.14,
  },
  gunbatimi: {
    ad: 'Gün batımı',
    zemin: ['#46339f', '#a5479f', '#ee8f66'],
    isik: [['#7a5cf0', 0.5, 0.05, 0.05], ['#ff9fc4', 0.35, 0.95, 0.35], ['#ffc27d', 0.45, 0.5, 1]],
    yazi: '#ffffff', soluk: '#ffeef0', etiket: ['#ffffff', 0.2, '#ffffff'], cizgi: ['#d9d0ff', '#ffffff', '#ffe1b0'],
    diken: ['#ffd3e6', '#ffffff', '#ffe3b8'], kure: ['#e77cae', '#7a3a9e'], ay: '#fff3dc', yildiz: '#ffffff',
    logo: ['#ffffff', '#ffe3c4', '#ffffff', '#ffe0b8'], ayrac: 0.3,
  },
};
export const VARSAYILAN_TEMA = 'gece';
