// ─────────────────────────────────────────────────────────────────
// routes/jobcards.js  —  Job Card Management
// Includes sub-routes for services and parts used
// ─────────────────────────────────────────────────────────────────
const router = require('express').Router();
const db     = require('../db');

// ── GET all job cards ─────────────────────────────────────────────
// GET /api/jobcards?status=In-Progress&mechanicId=1
router.get('/', async (req, res) => {
  try {
    const { status, mechanicId, vehicleId } = req.query;
    let sql = `
      SELECT JC.*,
             V.RegNumber,
             CONCAT(V.Make,' ',V.Model)           AS VehicleModel,
             CONCAT(C.FirstName,' ',C.LastName)   AS CustomerName,
             C.Phone                              AS CustomerPhone,
             M.Name                               AS MechanicName
      FROM   JOB_CARD JC
      JOIN   VEHICLE  V ON JC.VehicleID  = V.VehicleID
      JOIN   CUSTOMER C ON V.CustomerID  = C.CustomerID
      LEFT JOIN MECHANIC M ON JC.MechanicID = M.MechanicID
    `;
    const wheres = []; const params = [];
    if (status)     { wheres.push('JC.Status = ?');      params.push(status); }
    if (mechanicId) { wheres.push('JC.MechanicID = ?');  params.push(mechanicId); }
    if (vehicleId)  { wheres.push('JC.VehicleID = ?');   params.push(vehicleId); }
    if (wheres.length) sql += ' WHERE ' + wheres.join(' AND ');
    sql += ' ORDER BY JC.OpenDate DESC';

    const [rows] = await db.query(sql, params);
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── GET single job card with full details ─────────────────────────
// GET /api/jobcards/:id
router.get('/:id', async (req, res) => {
  try {
    const [[jc]] = await db.query(`
      SELECT JC.*,
             V.RegNumber, CONCAT(V.Make,' ',V.Model) AS VehicleModel,
             V.FuelType, V.Mileage,
             CONCAT(C.FirstName,' ',C.LastName) AS CustomerName, C.Phone,
             M.Name AS MechanicName
      FROM JOB_CARD JC
      JOIN VEHICLE V ON JC.VehicleID=V.VehicleID
      JOIN CUSTOMER C ON V.CustomerID=C.CustomerID
      LEFT JOIN MECHANIC M ON JC.MechanicID=M.MechanicID
      WHERE JC.JobCardID=?`, [req.params.id]
    );
    if (!jc) return res.status(404).json({ success: false, error: 'Job card not found' });

    const [services] = await db.query(`
      SELECT JS.*, S.ServiceName, S.Description
      FROM JOB_SERVICE JS JOIN SERVICE S ON JS.ServiceID=S.ServiceID
      WHERE JS.JobCardID=?`, [req.params.id]
    );

    const [parts] = await db.query(`
      SELECT PU.*, SP.PartName, SP.PartNumber, SP.Category
      FROM PARTS_USED PU JOIN SPARE_PART SP ON PU.PartID=SP.PartID
      WHERE PU.JobCardID=?`, [req.params.id]
    );

    const svcTotal   = services.reduce((s, r) => s + parseFloat(r.ActualCharge || 0), 0);
    const partsTotal = parts.reduce((s, r) => s + (r.QuantityUsed * parseFloat(r.UnitPrice)), 0);

    res.json({
      success: true,
      data: { ...jc, services, parts, svcTotal, partsTotal, grandTotal: svcTotal + partsTotal }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── CREATE job card ───────────────────────────────────────────────
// POST /api/jobcards
router.post('/', async (req, res) => {
  try {
    const { vehicleId, mechanicId, complaint, diagNotes } = req.body;
    if (!vehicleId || !complaint) {
      return res.status(400).json({ success: false, error: 'vehicleId and complaint are required' });
    }
    const [result] = await db.query(
      `INSERT INTO JOB_CARD (VehicleID,MechanicID,OpenDate,Status,Complaint,DiagNotes)
       VALUES (?,?,CURRENT_TIMESTAMP,'Pending',?,?)`,
      [vehicleId, mechanicId||null, complaint, diagNotes||null]
    );
    res.status(201).json({
      success: true, message: 'Job card opened',
      data: { JobCardID: result.insertId, status: 'Pending' }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── UPDATE job card status / notes ───────────────────────────────
// PATCH /api/jobcards/:id/status
router.patch('/:id/status', async (req, res) => {
  try {
    const { status, diagNotes, mechanicId } = req.body;
    const valid = ['Pending','In-Progress','Completed','Delivered'];
    if (!valid.includes(status)) {
      return res.status(400).json({ success: false, error: `Status must be one of: ${valid.join(', ')}` });
    }
    const closeDate = ['Completed','Delivered'].includes(status) ? 'CURRENT_TIMESTAMP' : 'NULL';
    let sql = `UPDATE JOB_CARD SET Status=?, CloseDate=${closeDate}`;
    const params = [status];
    if (diagNotes !== undefined) { sql += ', DiagNotes=?'; params.push(diagNotes); }
    if (mechanicId !== undefined) { sql += ', MechanicID=?'; params.push(mechanicId); }
    sql += ' WHERE JobCardID=?'; params.push(req.params.id);

    const [result] = await db.query(sql, params);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, error: 'Job card not found' });
    res.json({ success: true, message: `Job card status → ${status}` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── ADD service to job card ───────────────────────────────────────
// POST /api/jobcards/:id/services
router.post('/:id/services', async (req, res) => {
  try {
    const jid = req.params.id;
    const { serviceId, actualCharge } = req.body;
    if (!serviceId) return res.status(400).json({ success: false, error: 'serviceId required' });

    // Check duplicate
    const [[dup]] = await db.query(
      'SELECT JSID FROM JOB_SERVICE WHERE JobCardID=? AND ServiceID=?', [jid, serviceId]
    );
    if (dup) return res.status(409).json({ success: false, error: 'Service already added to this job card' });

    const [[svc]] = await db.query('SELECT * FROM SERVICE WHERE ServiceID=?', [serviceId]);
    if (!svc) return res.status(404).json({ success: false, error: 'Service not found' });

    const charge = actualCharge || svc.BaseCharge;
    const [result] = await db.query(
      'INSERT INTO JOB_SERVICE (JobCardID,ServiceID,ActualCharge,ServiceDate) VALUES (?,?,?,CURRENT_DATE)',
      [jid, serviceId, charge]
    );
    res.status(201).json({
      success: true, message: `${svc.ServiceName} added to job card`,
      data: { JSID: result.insertId, ServiceName: svc.ServiceName, charge }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── REMOVE service from job card ──────────────────────────────────
// DELETE /api/jobcards/:id/services/:jsid
router.delete('/:id/services/:jsid', async (req, res) => {
  try {
    const [result] = await db.query(
      'DELETE FROM JOB_SERVICE WHERE JSID=? AND JobCardID=?', [req.params.jsid, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, error: 'Service entry not found' });
    res.json({ success: true, message: 'Service removed from job card' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── ADD part to job card (TRIGGER simulated in app layer) ─────────
// POST /api/jobcards/:id/parts
router.post('/:id/parts', async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const { partId, quantityUsed } = req.body;
    const jid = req.params.id;
    if (!partId || !quantityUsed) {
      return res.status(400).json({ success: false, error: 'partId and quantityUsed required' });
    }

    // Lock row and check stock
    const [[part]] = await conn.query(
      'SELECT * FROM SPARE_PART WHERE PartID=? FOR UPDATE', [partId]
    );
    if (!part) { await conn.rollback(); return res.status(404).json({ success: false, error: 'Part not found' }); }
    if (part.QuantityInStock < quantityUsed) {
      await conn.rollback();
      return res.status(409).json({
        success: false,
        error: `Insufficient stock. Requested: ${quantityUsed}, Available: ${part.QuantityInStock}`
      });
    }

    // Insert part usage
    const [result] = await conn.query(
      'INSERT INTO PARTS_USED (JobCardID,PartID,QuantityUsed,UnitPrice) VALUES (?,?,?,?)',
      [jid, partId, quantityUsed, part.UnitPrice]
    );

    // Reduce stock (replicates TRIGGER trg_reduce_stock)
    await conn.query(
      'UPDATE SPARE_PART SET QuantityInStock = QuantityInStock - ? WHERE PartID=?',
      [quantityUsed, partId]
    );

    await conn.commit();
    res.status(201).json({
      success: true,
      message: `${part.PartName} ×${quantityUsed} added. Stock: ${part.QuantityInStock - quantityUsed}`,
      data: { PUID: result.insertId, stockRemaining: part.QuantityInStock - quantityUsed }
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, error: err.message });
  } finally {
    conn.release();
  }
});

// ── DELETE job card ───────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const [[invCheck]] = await db.query('SELECT InvoiceID FROM INVOICE WHERE JobCardID=?', [req.params.id]);
    if (invCheck) return res.status(409).json({ success: false, error: 'Cannot delete: invoice exists for this job card' });
    // Cascade handled by FK: JOB_SERVICE and PARTS_USED deleted automatically
    const [result] = await db.query('DELETE FROM JOB_CARD WHERE JobCardID=?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, error: 'Job card not found' });
    res.json({ success: true, message: 'Job card deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
