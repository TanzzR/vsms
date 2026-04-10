// routes/services.js
const router = require('express').Router();
const db     = require('../db');

router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT S.*, COUNT(JS.JSID) AS timesUsed,
             COALESCE(SUM(JS.ActualCharge),0) AS totalRevenue
      FROM SERVICE S
      LEFT JOIN JOB_SERVICE JS ON S.ServiceID=JS.ServiceID
      GROUP BY S.ServiceID ORDER BY timesUsed DESC`
    );
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const [[row]] = await db.query('SELECT * FROM SERVICE WHERE ServiceID=?', [req.params.id]);
    if (!row) return res.status(404).json({ success: false, error: 'Service not found' });
    res.json({ success: true, data: row });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.post('/', async (req, res) => {
  try {
    const { serviceName, description, baseCharge, duration } = req.body;
    if (!serviceName || !baseCharge) return res.status(400).json({ success: false, error: 'serviceName and baseCharge required' });
    const [[dup]] = await db.query('SELECT ServiceID FROM SERVICE WHERE ServiceName=?', [serviceName]);
    if (dup) return res.status(409).json({ success: false, error: 'Service already exists' });
    const [result] = await db.query(
      'INSERT INTO SERVICE (ServiceName,Description,BaseCharge,Duration) VALUES (?,?,?,?)',
      [serviceName, description||null, baseCharge, duration||60]
    );
    res.status(201).json({ success: true, message: 'Service added', data: { ServiceID: result.insertId } });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.put('/:id', async (req, res) => {
  try {
    const { serviceName, description, baseCharge, duration } = req.body;
    const [result] = await db.query(
      'UPDATE SERVICE SET ServiceName=?,Description=?,BaseCharge=?,Duration=? WHERE ServiceID=?',
      [serviceName, description, baseCharge, duration, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, error: 'Service not found' });
    res.json({ success: true, message: 'Service updated' });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.delete('/:id', async (req, res) => {
  try {
    const [[used]] = await db.query('SELECT COUNT(*) AS cnt FROM JOB_SERVICE WHERE ServiceID=?', [req.params.id]);
    if (used.cnt > 0) return res.status(409).json({ success: false, error: `Service used in ${used.cnt} job(s). Cannot delete.` });
    const [result] = await db.query('DELETE FROM SERVICE WHERE ServiceID=?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, error: 'Service not found' });
    res.json({ success: true, message: 'Service deleted' });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

module.exports = router;
