// routes/mechanics.js
const router = require('express').Router();
const db     = require('../db');

// GET /api/mechanics
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT M.*,
             COUNT(JC.JobCardID)                           AS totalJobs,
             SUM(JC.Status='Completed')                    AS completedJobs,
             SUM(JC.Status IN ('Pending','In-Progress'))   AS activeJobs
      FROM   MECHANIC M
      LEFT JOIN JOB_CARD JC ON M.MechanicID = JC.MechanicID
      GROUP BY M.MechanicID
      ORDER BY M.MechanicID
    `);
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/mechanics/:id
router.get('/:id', async (req, res) => {
  try {
    const [[mech]] = await db.query('SELECT * FROM MECHANIC WHERE MechanicID=?', [req.params.id]);
    if (!mech) return res.status(404).json({ success: false, error: 'Mechanic not found' });
    const [jobs] = await db.query(
      `SELECT JC.JobCardID, JC.OpenDate, JC.Status, V.RegNumber,
              CONCAT(V.Make,' ',V.Model) AS Vehicle
       FROM JOB_CARD JC JOIN VEHICLE V ON JC.VehicleID=V.VehicleID
       WHERE JC.MechanicID=? ORDER BY JC.OpenDate DESC`, [req.params.id]
    );
    res.json({ success: true, data: { ...mech, jobs } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/mechanics
router.post('/', async (req, res) => {
  try {
    const { name, phone, specialization, experienceYrs, hireDate, salary } = req.body;
    if (!name || !phone) return res.status(400).json({ success: false, error: 'name and phone required' });
    const [[dup]] = await db.query('SELECT MechanicID FROM MECHANIC WHERE Phone=?', [phone]);
    if (dup) return res.status(409).json({ success: false, error: 'Phone already registered' });
    const [result] = await db.query(
      'INSERT INTO MECHANIC (Name,Phone,Specialization,ExperienceYrs,HireDate,Salary) VALUES (?,?,?,?,?,?)',
      [name, phone, specialization||null, experienceYrs||0, hireDate||null, salary||0]
    );
    res.status(201).json({ success: true, message: 'Mechanic added', data: { MechanicID: result.insertId } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/mechanics/:id
router.put('/:id', async (req, res) => {
  try {
    const { name, phone, specialization, experienceYrs, hireDate, salary } = req.body;
    const [result] = await db.query(
      'UPDATE MECHANIC SET Name=?,Phone=?,Specialization=?,ExperienceYrs=?,HireDate=?,Salary=? WHERE MechanicID=?',
      [name, phone, specialization, experienceYrs, hireDate, salary, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, error: 'Mechanic not found' });
    res.json({ success: true, message: 'Mechanic updated' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/mechanics/:id
router.delete('/:id', async (req, res) => {
  try {
    await db.query('UPDATE JOB_CARD SET MechanicID=NULL WHERE MechanicID=?', [req.params.id]);
    const [result] = await db.query('DELETE FROM MECHANIC WHERE MechanicID=?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, error: 'Mechanic not found' });
    res.json({ success: true, message: 'Mechanic deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
