const admin = require('firebase-admin');
const crypto = require('crypto');
if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)), databaseURL: process.env.FIREBASE_DB_URL });
const ref = p => admin.database().ref(p);
const get = async p => (await ref(p).once('value')).val();
const r2 = n => Math.round(n * 100) / 100;
const hash = t => crypto.createHash('sha256').update(String(t)).digest('hex');
const id = v => /^[\w-]{3,128}$/.test(v || '') ? v : null;
const bad = (m, c = 400) => { throw Object.assign(new Error(m), { c }); };

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method !== 'POST') bad('POST only', 405);
    const b = req.body || {};
    const user = async () => {
      try { return (await admin.auth().verifyIdToken((req.headers.authorization || '').slice(7))).uid; }
      catch (e) { bad('Login required', 401); }
    };
    // Calls from the other app, using its link token
    if (b.action === 'balance' || b.action === 'disconnect') {
      const h = hash(b.token), l = await get('wlinkTokens/' + h);
      if (!l || req.headers.origin !== l.origin) bad('Not linked', 401);
      if (b.action === 'disconnect') { await unlink(l.uid, h); return res.json({ ok: true }); }
      const w = (await get(`users/${l.uid}/wallet`)) || {};
      return res.json({ ok: true, balance: r2(w.balance || 0) });
    }
    // Seller checks an order before giving the subscription
    if (b.action === 'verify') {
      if (!id(b.seller) || !id(b.orderId)) bad('Bad order');
      const o = await get(`wlinkOrders/${b.seller}/${b.orderId}`);
      return res.json({ ok: true, paid: !!o && o.status === 'paid', amount: o ? o.amount : 0 });
    }
    // Calls from RaptorPay itself (logged-in user)
    const uid = await user();
    if (b.action === 'list') return res.json({ ok: true, apps: (await get('wlinkUser/' + uid)) || {} });
    if (b.action === 'unlink') {
      if (!id(b.link)) bad('Bad link');
      await unlink(uid, b.link); return res.json({ ok: true });
    }
    const app = String(b.app || 'App').slice(0, 40), origin = String(b.origin || '').slice(0, 100);
    if (b.action === 'connect') {
      if (!/^https:\/\/[^/]+$/.test(origin) || !id(b.seller)) bad('https website required');
      const token = crypto.randomBytes(32).toString('hex'), h = hash(token);
      await ref().update({ ['wlinkTokens/' + h]: { uid, origin }, [`wlinkUser/${uid}/${h}`]: { app, origin, ts: Date.now() } });
      return res.json({ ok: true, token });
    }
    if (b.action === 'pay') {
      const seller = id(b.seller), oid = id(b.orderId), a = r2(Number(b.amount));
      if (!seller || !oid || !(a >= 1 && a <= 100000)) bad('Bad payment');
      if (seller === uid) bad('You cannot pay yourself');
      if (!(await get(`users/${seller}/wallet`))) bad('Seller not found');
      const order = ref(`wlinkOrders/${seller}/${oid}`);
      const lock = await order.transaction(c => c ? undefined : { uid, amount: a, status: 'pending' });
      if (!lock.committed) bad('Order already used', 409);
      let ok = false;
      await ref(`users/${uid}/wallet`).transaction(w => {
        ok = false;
        if (!w) return w;
        if ((w.balance || 0) < a) return;
        ok = true; w.balance = r2(w.balance - a); return w;
      });
      if (!ok) { await order.remove(); bad('Not enough balance'); }
      const tid = `WP-${seller.slice(0, 8)}-${oid}`;
      const tx = type => ({ id: tid, type, amount: a, item: String(b.item || 'Payment').slice(0, 60), app: `${app} ${origin}`, ts: Date.now() });
      // One atomic write: credit seller, mark paid, save both histories
      await ref().update({
        [`users/${seller}/wallet/balance`]: admin.database.ServerValue.increment(a),
        [`wlinkOrders/${seller}/${oid}/status`]: 'paid',
        [`walletLinkTx/${uid}/${tid}`]: tx('buy'),
        [`walletLinkTx/${seller}/${tid}`]: tx('add')
      }).catch(async e => { await ref(`users/${uid}/wallet/balance`).set(admin.database.ServerValue.increment(a)); await order.remove(); throw e; });
      return res.json({ ok: true });
    }
    bad('Unknown action');
  } catch (e) {
    if (!e.c) console.error(e);
    res.status(e.c || 500).json({ ok: false, error: e.c ? e.message : 'Server error' });
  }
};
function unlink(uid, h) {
  return get(`wlinkUser/${uid}/${h}`).then(x => x && ref().update({ ['wlinkTokens/' + h]: null, [`wlinkUser/${uid}/${h}`]: null }));
}
