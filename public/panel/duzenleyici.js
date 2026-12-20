// Yönetim paneli: zengin metin düzenleyici ve görsel yükleme.
(() => {
  const form = document.getElementById('duzenle');
  const degisti = () => form.dispatchEvent(new Event('degisti'));

  // Büyük fotoğrafları yüklemeden önce tarayıcıda küçültür.
  async function kucult(dosya) {
    if (!dosya.type.startsWith('image/') || dosya.size < 300 * 1024) return dosya;
    try {
      const resim = await createImageBitmap(dosya);
      const oran = Math.min(1, 1800 / Math.max(resim.width, resim.height));
      const tuval = document.createElement('canvas');
      tuval.width = Math.round(resim.width * oran);
      tuval.height = Math.round(resim.height * oran);
      const c = tuval.getContext('2d');
      c.fillStyle = '#fff';
      c.fillRect(0, 0, tuval.width, tuval.height);
      c.drawImage(resim, 0, 0, tuval.width, tuval.height);
      const blob = await new Promise((coz) => tuval.toBlob(coz, 'image/jpeg', 0.86));
      return blob && blob.size < dosya.size ? new File([blob], dosya.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : dosya;
    } catch {
      return dosya;
    }
  }

  async function yukle(dosya, durum) {
    durum.textContent = 'Yükleniyor…';
    durum.dataset.durum = '';
    try {
      const govde = new FormData();
      govde.append('dosya', await kucult(dosya));
      const yanit = await fetch('/yonetim/yukle/', { method: 'POST', body: govde });
      const sonuc = await yanit.json().catch(() => ({}));
      if (!yanit.ok) throw new Error(sonuc.hata || 'Yüklenemedi. Lütfen yeniden deneyiniz.');
      durum.textContent = '';
      return sonuc;
    } catch (hata) {
      durum.textContent = hata.message || 'Yüklenemedi. İnternet bağlantınızı kontrol ediniz.';
      durum.dataset.durum = 'hata';
      return null;
    }
  }

  // ----- Kapak görseli alanı -----
  document.querySelectorAll('[data-gorsel]').forEach((alan) => {
    const gizli = alan.querySelector('input[type=hidden]');
    const onizleme = alan.querySelector('.gorsel-onizleme');
    const sec = alan.querySelector('[data-sec]');
    const kaldir = alan.querySelector('[data-kaldir]');
    const durum = alan.querySelector('.yukleme-durum');
    const goster = (yol) => {
      gizli.value = yol;
      onizleme.hidden = !yol;
      onizleme.innerHTML = '';
      if (yol) onizleme.append(Object.assign(new Image(), { src: yol, alt: '' }));
      kaldir.hidden = !yol;
      sec.textContent = yol ? 'Görseli değiştir' : 'Görsel seç';
      degisti();
    };
    alan.querySelector('input[type=file]').addEventListener('change', async (olay) => {
      const dosya = olay.target.files[0];
      olay.target.value = '';
      if (!dosya) return;
      const sonuc = await yukle(dosya, durum);
      if (sonuc) goster(sonuc.yol);
    });
    kaldir.addEventListener('click', () => goster(''));
  });

  // ----- Zengin metin -----
  const IZINLI = new Set(['P', 'H2', 'H3', 'STRONG', 'B', 'EM', 'I', 'U', 'UL', 'OL', 'LI', 'A', 'BLOCKQUOTE', 'BR', 'IMG']);
  // Word veya internetten yapıştırılan metni sadeleştirir: yalnızca temel biçimler kalır.
  function sadelestir(html) {
    const belge = new DOMParser().parseFromString(html, 'text/html');
    belge.querySelectorAll('script,style,meta,link,title,head,svg,iframe,object').forEach((e) => e.remove());
    const gez = (dugum) => {
      [...dugum.children].forEach((e) => {
        gez(e);
        const ad = e.tagName === 'H1' ? 'H2' : /^H[4-6]$/.test(e.tagName) ? 'H3' : e.tagName === 'DIV' ? 'P' : e.tagName;
        if (!IZINLI.has(ad) || (ad === 'IMG' && !/^https?:|^\/dosya\//.test(e.getAttribute('src') || ''))) {
          e.replaceWith(...e.childNodes);
          return;
        }
        const yeni = belge.createElement(ad);
        if (ad === 'A' && /^(https?:|mailto:|\/)/.test(e.getAttribute('href') || '')) yeni.setAttribute('href', e.getAttribute('href'));
        if (ad === 'IMG') {
          yeni.setAttribute('src', e.getAttribute('src'));
          yeni.setAttribute('alt', e.getAttribute('alt') || '');
        }
        yeni.append(...e.childNodes);
        e.replaceWith(yeni);
      });
    };
    gez(belge.body);
    return belge.body.innerHTML;
  }

  document.querySelectorAll('[data-zengin]').forEach((kutu) => {
    const alan = kutu.querySelector('.yazi-alani');
    const gizli = kutu.querySelector('textarea');
    const durum = kutu.querySelector('.yukleme-durum');
    const satir = kutu.querySelector('.baglanti-satir');
    const adres = satir.querySelector('input');
    let secim = null;
    const esitle = () => {
      gizli.value = alan.innerHTML.trim() === '<br>' ? '' : alan.innerHTML;
    };
    const komut = (ad, deger) => {
      alan.focus();
      document.execCommand(ad, false, deger);
      esitle();
      degisti();
    };
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p');
    } catch {}
    // Paragrafa alınmamış düz satırları paragraf yapar (ilk satır çoğu zaman böyle kalır).
    const toparla = () => {
      let p = null;
      [...alan.childNodes].forEach((d) => {
        const blok = d.nodeType === 1 && /^(P|H2|H3|UL|OL|BLOCKQUOTE|FIGURE|HR)$/.test(d.tagName);
        if (blok) return (p = null);
        if (d.nodeType === 3 && !d.textContent.trim() && !p) return d.remove();
        if (d.nodeType === 1 && d.tagName === 'BR' && !p) return d.remove();
        if (!p) {
          p = document.createElement('p');
          d.before(p);
        }
        p.append(d);
      });
    };
    alan.addEventListener('input', esitle);
    alan.addEventListener('blur', esitle);
    form.addEventListener('submit', () => {
      toparla();
      esitle();
    });
    alan.addEventListener('paste', (olay) => {
      const html = olay.clipboardData.getData('text/html');
      const duz = olay.clipboardData.getData('text/plain');
      olay.preventDefault();
      if (html) document.execCommand('insertHTML', false, sadelestir(html));
      else document.execCommand('insertText', false, duz);
      esitle();
    });
    kutu.querySelectorAll('[data-komut]').forEach((d) =>
      d.addEventListener('click', () => {
        const blok = d.dataset.deger;
        // Aynı blok düğmesine ikinci kez basılırsa düz yazıya döner
        const simdiki = blok && document.queryCommandValue('formatBlock').toLowerCase();
        komut(d.dataset.komut, blok ? (simdiki === blok && blok !== 'p' ? 'p' : blok) : undefined);
      })
    );
    const secimiSakla = () => {
      const s = getSelection();
      secim = s.rangeCount && alan.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null;
    };
    const secimiGeriYukle = () => {
      alan.focus();
      if (!secim) return;
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(secim);
    };
    kutu.querySelector('[data-baglanti]').addEventListener('click', () => {
      secimiSakla();
      const mevcut = secim?.startContainer.parentElement?.closest('a');
      adres.value = mevcut ? mevcut.getAttribute('href') : '';
      satir.hidden = false;
      adres.focus();
    });
    const baglantiKapat = () => {
      satir.hidden = true;
      secimiGeriYukle();
    };
    satir.querySelector('[data-baglanti-ekle]').addEventListener('click', () => {
      let a = adres.value.trim();
      if (!a) return adres.focus();
      if (!/^(https?:\/\/|mailto:|\/)/i.test(a)) a = 'https://' + a;
      satir.hidden = true;
      secimiGeriYukle();
      if (secim && secim.collapsed) document.execCommand('insertHTML', false, `<a href="${a.replace(/"/g, '&quot;')}">${a.replace(/</g, '&lt;')}</a>`);
      else document.execCommand('createLink', false, a);
      esitle();
      degisti();
    });
    satir.querySelector('[data-baglanti-kaldir]').addEventListener('click', () => {
      satir.hidden = true;
      secimiGeriYukle();
      document.execCommand('unlink');
      esitle();
      degisti();
    });
    satir.querySelector('[data-baglanti-vazgec]').addEventListener('click', baglantiKapat);
    adres.addEventListener('keydown', (olay) => {
      if (olay.key === 'Enter') {
        olay.preventDefault();
        satir.querySelector('[data-baglanti-ekle]').click();
      } else if (olay.key === 'Escape') baglantiKapat();
    });

    const dosyaEkle = (girdi, olustur) =>
      girdi.addEventListener('click', secimiSakla) ||
      girdi.addEventListener('change', async () => {
        const dosya = girdi.files[0];
        girdi.value = '';
        if (!dosya) return;
        const sonuc = await yukle(dosya, durum);
        if (!sonuc) return;
        secimiGeriYukle();
        document.execCommand('insertHTML', false, olustur(sonuc));
        esitle();
        degisti();
      });
    const kacis = (m) => m.replace(/[&<>"]/g, (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[k]);
    dosyaEkle(kutu.querySelector('[data-gorsel-ekle]'), (s) => `<p><img src="${s.yol}" alt=""></p><p><br></p>`);
    dosyaEkle(kutu.querySelector('[data-belge-ekle]'), (s) => `<a href="${s.yol}">${kacis(s.ad)}</a> `);
  });
})();
