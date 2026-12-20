// Yeni yorum ve başvurularda e-posta bildirimi.
// RESEND_API_KEY ve BILDIRIM_EPOSTA tanımlı değilse hiçbir şey göndermez; site çalışmaya devam eder.
export async function bildir(konu, metin) {
  const anahtar = process.env.RESEND_API_KEY;
  const alici = process.env.BILDIRIM_EPOSTA;
  if (!anahtar || !alici) return false;
  try {
    const yanit = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${anahtar}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.BILDIRIM_GONDEREN || 'TinnitusLab <onboarding@resend.dev>',
        to: [alici],
        subject: `TinnitusLab: ${konu}`,
        text: metin,
      }),
      signal: AbortSignal.timeout(6000),
    });
    return yanit.ok;
  } catch (hata) {
    console.error('Bildirim gönderilemedi:', hata);
    return false;
  }
}
