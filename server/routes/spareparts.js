// routes/spareparts.js
const router = require('express').Router();
const db     = require('../db');

// GET /api/spareparts?lowstock=true
router.get('/', async (req, res) => {
  try {
    const { lowstock, category } = req.query;
    let sql = 'SELECT * FROM SPARE_PART';
    const wheres = []; const params = [];
    if (lowstock === 'true') wheres.push('QuantityInStock <= ReorderLevel');
    if (category) { wheres.push('Category = ?'); params.push(category); }
    if (wheres.length) sql += ' WHERE ' + wheres.join(' AND ');
    sql += ' ORDER BY QuantityInStock ASC';
    const [rows] = await db.query(sql, params);
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const [[row]] = await db.query('SELECT * FROM SPARE_PART WHERE PartID=?', [req.params.id]);
    if (!row) return res.status(404).json({ success: false, error: 'Part not found' });
    res.json({ success: true, data: row });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.post('/', async (req, res) => {
  try {
    const { partName, partNumber, category, unitPrice, quantityInStock, reorderLevel } = req.body;
    if (!partName || !unitPrice) return res.status(400).json({ success: false, error: 'partName and unitPrice required' });
    const [result] = await db.query(
      'INSERT INTO SPARE_PART (PartName,PartNumber,Category,UnitPrice,QuantityInStock,ReorderLevel) VALUES (?,?,?,?,?,?)',
      [partName, partNumber||null, category||null, unitPrice, quantityInStock||0, reorderLevel||10]
    );
    res.status(201).json({ success: true, message: 'Part added', data: { PartID: result.insertId } });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.put('/:id', async (req, res) => {
  try {
    const { partName, partNumber, category, unitPrice, quantityInStock, reorderLevel } = req.body;
    const [result] = await db.query(
      'UPDATE SPARE_PART SET PartName=?,PartNumber=?,Category=?,UnitPrice=?,QuantityInStock=?,ReorderLevel=? WHERE PartID=?',
      [partName, partNumber, category, unitPrice, quantityInStock, reorderLevel, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, error: 'Part not found' });
    res.json({ success: true, message: 'Part updated' });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// PATCH /api/spareparts/:id/restock  — add stock
router.patch('/:id/restock', async (req, res) => {
  try {
    const { quantity } = req.body;
    if (!quantity || quantity < 1) return res.status(400).json({ success: false, error: 'quantity must be >= 1' });
    const [[before]] = await db.query('SELECT QuantityInStock FROM SPARE_PART WHERE PartID=?', [req.params.id]);
    if (!before) return res.status(404).json({ success: false, error: 'Part not found' });
    await db.query('UPDATE SPARE_PART SET QuantityInStock=QuantityInStock+? WHERE PartID=?', [quantity, req.params.id]);
    const newStock = before.QuantityInStock + parseInt(quantity);
    res.json({ success: true, message: `Restocked. New stock: ${newStock}`, data: { newStock } });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

router.delete('/:id', async (req, res) => {
  try {
    const [[used]] = await db.query('SELECT COUNT(*) AS cnt FROM PARTS_USED WHERE PartID=?', [req.params.id]);
    if (used.cnt > 0) return res.status(409).json({ success: false, error: `Part used in ${used.cnt} job(s). Cannot delete.` });
    const [result] = await db.query('DELETE FROM SPARE_PART WHERE PartID=?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, error: 'Part not found' });
    res.json({ success: true, message: 'Part deleted' });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

module.exports = router;
