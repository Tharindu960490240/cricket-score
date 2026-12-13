// Tournaments are stored in Postgres, one row per tournament (table "tournaments", created automatically):
//   id TEXT, name TEXT, data JSONB ({ T }), updated BIGINT, created BIGINT
// GET    /api/state            -> {index:[{id,name,updated}], latest}   (public)
// GET    /api/state?t=ID       -> {data:{T}, updated}                    (public, cached 2s at the edge)
// POST   /api/state {t, data}  -> save a tournament                      (admin)
// DELETE /api/state?t=ID       -> delete a tournament                    (admin)
const { db, configured, checkToken, body } = require('./_lib');
const clean = (s) => String(s || '').replace(/[^a-z0-9]/gi, '').slice(0, 24);

module.exports = async (req, res) => {
  if (!configured()) { res.setHeader('Cache-Control', 'no-store'); return res.status(503).json({ error: 'storage-not-configured' }); }
  try {
    const pool = await db();
    if (req.method === 'GET') {
      res.setHeader('Cache-Control', req.query.fresh ? 'no-store' : 'public, max-age=0, s-maxage=2, stale-while-revalidate=4');
      const t = clean(req.query.t);
      if (!t) {
        const { rows } = await pool.query('SELECT id, name, updated FROM tournaments ORDER BY updated DESC LIMIT 50');
        const index = rows.map((r) => ({ id: r.id, name: r.name, updated: Number(r.updated) }));
        return res.status(200).json({ index, latest: index[0] ? index[0].id : null });
      }
      const { rows } = await pool.query('SELECT data, updated FROM tournaments WHERE id = $1', [t]);
      if (!rows.length) return res.status(404).json({ error: 'not-found' });
      return res.status(200).json({ data: rows[0].data, updated: Number(rows[0].updated) });
    }
    res.setHeader('Cache-Control', 'no-store');
    if (!checkToken(req)) return res.status(401).json({ error: 'login-required' });
    if (req.method === 'POST') {
      const b = body(req); const t = clean(b.t);
      if (!t || !b.data || !b.data.T) return res.status(400).json({ error: 'bad-request' });
      const json = JSON.stringify(b.data);
      if (json.length > 4e6) return res.status(413).json({ error: 'too-large' });
      const updated = Date.now();
      await pool.query(
        `INSERT INTO tournaments (id, name, data, updated, created) VALUES ($1, $2, $3::jsonb, $4, $4)
         ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, data = EXCLUDED.data, updated = EXCLUDED.updated`,
        [t, String(b.data.T.name || 'Tournament').slice(0, 80), json, updated]
      );
      return res.status(200).json({ ok: true, updated });
    }
    if (req.method === 'DELETE') {
      await pool.query('DELETE FROM tournaments WHERE id = $1', [clean(req.query.t)]);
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
