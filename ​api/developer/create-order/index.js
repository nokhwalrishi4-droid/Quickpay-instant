module.exports = function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
  } catch (e) {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }

  const quickApi = body.quick_api || '';
  const amount = Number(body.amount) || 0;
  const title = body.title || 'Payment';

  if (!quickApi) {
    return res.status(400).json({ error: 'Missing quick_api key' });
  }
  if (amount <= 0) {
    return res.status(400).json({ error: 'Invalid amount' });
  }

  const orderId = 'RP_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7).toUpperCase();
  const useWallet = Boolean(body.use_wallet);
  const query =
    'orderId=' + encodeURIComponent(orderId) +
    '&order_id=' + encodeURIComponent(orderId) +
    '&amount=' + encodeURIComponent(amount) +
    '&title=' + encodeURIComponent(title);
  const paymentUrl = useWallet
    ? 'https://raptorpay.vercel.app/wallet?' + query
    : 'https://raptorpay.vercel.app/pay?' + query;

  return res.status(200).json({
    success: true,
    orderId: orderId,
    order_id: orderId,
    amount: amount,
    title: title,
    payment_url: paymentUrl,
    status: 'pending',
  });
};
