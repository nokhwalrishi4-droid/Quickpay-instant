module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const orderId = req.query && req.query.orderId ? String(req.query.orderId).trim() : '';
  const quickApi = req.query && req.query.quick_api ? String(req.query.quick_api).trim() : '';

  if (!orderId) {
    return res.status(400).json({ error: 'Missing orderId' });
  }
  if (!quickApi) {
    return res.status(400).json({ error: 'Missing quick_api key' });
  }

  // यहाँ अपने Database (Firebase / MongoDB / Supabase) से असली ऑर्डर स्टेटस पढ़ें:
  return res.status(200).json({
    orderId: orderId,
    status: 'pending',
  });
};
