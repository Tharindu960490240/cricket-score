// Tournaments are stored in MongoDB, one document per tournament:
//   { _id: "<id>", name, data: { T }, updated, created }
// GET    /api/state            -> {index:[{id,name,updated}], latest}   (public)
// GET    /api/state?t=ID       -> {data:{T}, updated}                    (public, cached 2s at the edge)
// POST   /api/state {t, data}  -> save a tournament                      (admin)
// DELETE /api/state?t=ID       -> delete a tournament                    (admin)
const { tournaments, configured, checkToken, body } = require('./_lib');
const clean = (s) => String(s || '').replace(/[^a-z0-9]/gi, '').slice(0, 24);

module.exports = async (req, res) => {
  if (!configured()) { res.setHeader('Cache-Control', 'no-store'); return res.status(503).json({ error: 'storage-not-configured' }); }
  try {
    const col = await tournaments();
    if (req.method === 'GET') {
      res.setHeader('Cache-Control', req.query.fresh ? 'no-store' : 'public, max-age=0, s-maxage=2, stale-while-revalidate=4');
      const t = clean(req.query.t);
      if (!t) {
        const rows = await col.find({}, { projection: { name: 1, updated: 1 } }).sort({ updated: -1 }).limit(50).toArray();
        const index = rows.map((r) => ({ id: r._id, name: r.name, updated: r.updated }));
        return res.status(200).json({ index, latest: index[0] ? index[0].id : null });
      }
      const doc = await col.findOne({ _id: t });
      if (!doc) return res.status(404).json({ error: 'not-found' });
      return res.status(200).json({ data: doc.data, updated: doc.updated });
    }
    res.setHeader('Cache-Control', 'no-store');
    if (!checkToken(req)) return res.status(401).json({ error: 'login-required' });
    if (req.method === 'POST') {
      const b = body(req); const t = clean(b.t);
      if (!t || !b.data || !b.data.T) return res.status(400).json({ error: 'bad-request' });
      if (JSON.stringify(b.data).length > 12e6) return res.status(413).json({ error: 'too-large' });
      const updated = Date.now();
      await col.updateOne(
        { _id: t },
        { $set: { name: String(b.data.T.name || 'Tournament').slice(0, 80), data: b.data, updated }, $setOnInsert: { created: updated } },
        { upsert: true }
      );
      return res.status(200).json({ ok: true, updated });
    }
    if (req.method === 'DELETE') {
      await col.deleteOne({ _id: clean(req.query.t) });
      return res.status(200).json({ ok: true });
    }
    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: 'method-not-allowed' });
  } catch (e) {
    console.error(e);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(500).json({ error: 'storage-error' });
  }
};
