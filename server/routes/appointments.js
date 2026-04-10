// routes/appointments.js
const router = require('express').Router();
const db     = require('../db');

// GET /api/appointments  (optional ?date=2024-12-01 &status=Booked)
router.get('/', async (req, res) => {
  try {
    const { date, status, customerId } = req.query;
    let sql = `
      SELECT A.*,
             CONCAT(C.FirstName,' ',C.LastName) AS CustomerName,
             C.Phone                             AS CustomerPhone,
             V.RegNumber,
             CONCAT(V.Make,' ',V.Model)          AS VehicleModel
      FROM   APPOINTMENT A
      JOIN   CUSTOMER C ON A.CustomerID = C.CustomerID
      JOIN   VEHICLE  V ON A.VehicleID  = V.VehicleID
    `;
    const wheres = []; const params = [];
    if (date)       { wheres.push('A.PreferredDate = ?');    params.push(date); }
    if (status)     { wheres.push('A.Status = ?');           params.push(status); }
    if (customerId) { wheres.push('A.CustomerID = ?');       params.push(customerId); }
    if (wheres.length) sql += ' WHERE ' + wheres.join(' AND ');
    sql += ' ORDER BY A.PreferredDate, A.TimeSlot';

    const [rows] = await db.query(sql, params);
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/appointments
router.post('/', async (req, res) => {
  try {
    const { customerId, vehicleId, preferredDate, timeSlot, notes } = req.body;
    if (!customerId || !vehicleId || !preferredDate) {
      return res.status(400).json({ success: false, error: 'customerId, vehicleId, preferredDate required' });
    }
    const [result] = await db.query(
      `INSERT INTO APPOINTMENT (CustomerID,VehicleID,PreferredDate,TimeSlot,Status,Notes)
       VALUES (?,?,?,?,'Booked',?)`,
      [customerId, vehicleId, preferredDate, timeSlot||null, notes||null]
    );
    res.status(201).json({ success: true, message: 'Appointment booked', data: { AppointmentID: result.insertId } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/appointments/:id/status
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const valid = ['Booked','Confirmed','Cancelled','Completed'];
    if (!valid.includes(status)) return res.status(400).json({ success: false, error: 'Invalid status' });
    const [result] = await db.query(
      'UPDATE APPOINTMENT SET Status=? WHERE AppointmentID=?', [status, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, error: 'Appointment not found' });
    res.json({ success: true, message: `Appointment status → ${status}` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/appointments/:id
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM APPOINTMENT WHERE AppointmentID=?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, error: 'Appointment not found' });
    res.json({ success: true, message: 'Appointment deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
