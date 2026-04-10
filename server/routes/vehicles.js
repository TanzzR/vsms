// ─────────────────────────────────────────────────────────────────
// routes/vehicles.js  —  Vehicle CRUD API
// ─────────────────────────────────────────────────────────────────
const router = require('express').Router();
const db     = require('../db');

// GET /api/vehicles  (optional ?customerId=1 or ?search=TN04)
router.get('/', async (req, res) => {
  try {
    const { customerId, search } = req.query;
    let sql = `
      SELECT V.*,
             CONCAT(C.FirstName,' ',C.LastName) AS ownerName,
             C.Phone AS ownerPhone
      FROM   VEHICLE V
      JOIN   CUSTOMER C ON V.CustomerID = C.CustomerID
    `;
    const params = [];
    const wheres = [];
    if (customerId) { wheres.push('V.CustomerID = ?'); params.push(customerId); }
    if (search)     { wheres.push('(V.RegNumber LIKE ? OR V.Make LIKE ? OR V.Model LIKE ?)'); params.push(`%${search}%`,`%${search}%`,`%${search}%`); }
    if (wheres.length) sql += ' WHERE ' + wheres.join(' AND ');
    sql += ' ORDER BY V.VehicleID DESC';

    const [rows] = await db.query(sql, params);
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/vehicles/:id  (with full service history)
router.get('/:id', async (req, res) => {
  try {
    const [[vehicle]] = await db.query(
      `SELECT V.*, CONCAT(C.FirstName,' ',C.LastName) AS ownerName
       FROM VEHICLE V JOIN CUSTOMER C ON V.CustomerID=C.CustomerID
       WHERE V.VehicleID=?`, [req.params.id]
    );
    if (!vehicle) return res.status(404).json({ success: false, error: 'Vehicle not found' });

    const [history] = await db.query(
      `SELECT JC.JobCardID, JC.OpenDate, JC.CloseDate, JC.Status,
              JC.Complaint, M.Name AS MechanicName
       FROM JOB_CARD JC
       LEFT JOIN MECHANIC M ON JC.MechanicID = M.MechanicID
       WHERE JC.VehicleID = ? ORDER BY JC.OpenDate DESC`, [req.params.id]
    );
    res.json({ success: true, data: { ...vehicle, serviceHistory: history } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/vehicles
router.post('/', async (req, res) => {
  try {
    const { regNumber, make, model, year, fuelType, color, engineCC, mileage, customerId } = req.body;
    if (!regNumber || !make || !model || !year || !customerId) {
      return res.status(400).json({ success: false, error: 'regNumber, make, model, year, customerId required' });
    }

    const [[dup]] = await db.query('SELECT VehicleID FROM VEHICLE WHERE RegNumber=?', [regNumber.toUpperCase()]);
    if (dup) return res.status(409).json({ success: false, error: 'Reg number already exists' });

    const [[cust]] = await db.query('SELECT CustomerID FROM CUSTOMER WHERE CustomerID=?', [customerId]);
    if (!cust) return res.status(404).json({ success: false, error: 'Customer not found' });

    const [result] = await db.query(
      `INSERT INTO VEHICLE (RegNumber,Make,Model,Year,FuelType,Color,EngineCC,Mileage,CustomerID)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [regNumber.toUpperCase(), make, model, year, fuelType||'Petrol', color||null, engineCC||null, mileage||0, customerId]
    );
    res.status(201).json({ success: true, message: 'Vehicle registered', data: { VehicleID: result.insertId } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/vehicles/:id
router.put('/:id', async (req, res) => {
  try {
    const { make, model, year, fuelType, color, engineCC, mileage } = req.body;
    const [result] = await db.query(
      `UPDATE VEHICLE SET Make=?,Model=?,Year=?,FuelType=?,Color=?,EngineCC=?,Mileage=?
       WHERE VehicleID=?`,
      [make, model, year, fuelType, color, engineCC, mileage, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, error: 'Vehicle not found' });
    res.json({ success: true, message: 'Vehicle updated' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/vehicles/:id
router.delete('/:id', async (req, res) => {
  try {
    const [[jcCheck]] = await db.query('SELECT COUNT(*) AS cnt FROM JOB_CARD WHERE VehicleID=?', [req.params.id]);
    if (jcCheck.cnt > 0) {
      return res.status(409).json({ success: false, error: `Cannot delete: vehicle has ${jcCheck.cnt} job card(s)` });
    }
    const [result] = await db.query('DELETE FROM VEHICLE WHERE VehicleID=?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, error: 'Vehicle not found' });
    res.json({ success: true, message: 'Vehicle deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
