// ─────────────────────────────────────────────────────────────────
// routes/customers.js  —  Customer CRUD API
// ─────────────────────────────────────────────────────────────────
const router = require('express').Router();
const db     = require('../db');

// ── GET all customers (with vehicle count) ────────────────────────
// GET /api/customers
// GET /api/customers?search=rajesh
router.get('/', async (req, res) => {
  try {
    const { search } = req.query;
    let sql = `
      SELECT C.*,
             COUNT(V.VehicleID) AS vehicleCount
      FROM   CUSTOMER C
      LEFT JOIN VEHICLE V ON C.CustomerID = V.CustomerID
    `;
    const params = [];
    if (search) {
      sql += ` WHERE CONCAT(C.FirstName,' ',C.LastName) LIKE ? OR C.Phone LIKE ? OR C.Email LIKE ?`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    sql += ` GROUP BY C.CustomerID ORDER BY C.CustomerID DESC`;
    const [rows] = await db.query(sql, params);
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── GET single customer with vehicles ────────────────────────────
// GET /api/customers/:id
router.get('/:id', async (req, res) => {
  try {
    const [[customer]] = await db.query(
      'SELECT * FROM CUSTOMER WHERE CustomerID = ?', [req.params.id]
    );
    if (!customer) return res.status(404).json({ success: false, error: 'Customer not found' });

    const [vehicles] = await db.query(
      'SELECT * FROM VEHICLE WHERE CustomerID = ?', [req.params.id]
    );
    res.json({ success: true, data: { ...customer, vehicles } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── CREATE customer ───────────────────────────────────────────────
// POST /api/customers
// Body: { firstName, lastName, phone, email, address, city }
router.post('/', async (req, res) => {
  try {
    const { firstName, lastName, phone, email, address, city } = req.body;
    if (!firstName || !lastName || !phone) {
      return res.status(400).json({ success: false, error: 'firstName, lastName, phone are required' });
    }

    // Check duplicate phone
    const [[existing]] = await db.query(
      'SELECT CustomerID FROM CUSTOMER WHERE Phone = ?', [phone]
    );
    if (existing) {
      return res.status(409).json({ success: false, error: 'Phone number already registered' });
    }

    const [result] = await db.query(
      `INSERT INTO CUSTOMER (FirstName, LastName, Phone, Email, Address, City, JoinDate)
       VALUES (?, ?, ?, ?, ?, ?, CURRENT_DATE)`,
      [firstName, lastName, phone, email || null, address || null, city || null]
    );

    res.status(201).json({
      success: true,
      message: 'Customer created',
      data: { CustomerID: result.insertId, firstName, lastName, phone }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── UPDATE customer ───────────────────────────────────────────────
// PUT /api/customers/:id
router.put('/:id', async (req, res) => {
  try {
    const { firstName, lastName, phone, email, address, city } = req.body;
    const { id } = req.params;

    const [[exists]] = await db.query(
      'SELECT CustomerID FROM CUSTOMER WHERE CustomerID = ?', [id]
    );
    if (!exists) return res.status(404).json({ success: false, error: 'Customer not found' });

    await db.query(
      `UPDATE CUSTOMER
       SET FirstName=?, LastName=?, Phone=?, Email=?, Address=?, City=?
       WHERE CustomerID=?`,
      [firstName, lastName, phone, email || null, address || null, city || null, id]
    );

    res.json({ success: true, message: `Customer ${id} updated` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── DELETE customer ───────────────────────────────────────────────
// DELETE /api/customers/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    // FK check: has vehicles?
    const [[vCheck]] = await db.query(
      'SELECT COUNT(*) AS cnt FROM VEHICLE WHERE CustomerID = ?', [id]
    );
    if (vCheck.cnt > 0) {
      return res.status(409).json({
        success: false,
        error: `Cannot delete: customer has ${vCheck.cnt} registered vehicle(s). Remove vehicles first.`
      });
    }

    const [result] = await db.query(
      'DELETE FROM CUSTOMER WHERE CustomerID = ?', [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: 'Customer not found' });
    }
    res.json({ success: true, message: `Customer ${id} deleted` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
