export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(200).send('Bot webhook is active');
  }

  const token = process.env.BOT_TOKEN;
  const msg = req.body?.message;

  if (msg?.text === '/start') {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: msg.chat.id,
        text: '✅ नमस्ते! GitHub + Vercel से बॉट सही चल रहा है।'
      })
    });
  }

  return res.status(200).json({ ok: true });
}
