// routes/reports.js
const router = require('express').Router();
const db     = require('../db');

// GET /api/reports/revenue?month=2024-11
router.get('/revenue', async (req, res) => {
  try {
    const [monthly] = await db.query(`
      SELECT DATE_FORMAT(IssueDate,'%Y-%m') AS Month,
             COUNT(*) AS Invoices,
             SUM(TotalAmount) AS Subtotal,
             SUM(TaxAmount)   AS Tax,
             SUM(FinalAmount) AS Revenue
      FROM INVOICE
      GROUP BY Month ORDER BY Month DESC LIMIT 12`
    );
    const [[total]] = await db.query(
      'SELECT SUM(FinalAmount) AS totalRevenue, COUNT(*) AS totalInvoices FROM INVOICE'
    );
    res.json({ success: true, data: { monthly, total } });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// GET /api/reports/lowstock
router.get('/lowstock', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM SPARE_PART WHERE QuantityInStock <= ReorderLevel ORDER BY QuantityInStock ASC'
    );
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// GET /api/reports/mechanic-performance
router.get('/mechanic-performance', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT M.MechanicID, M.Name, M.Specialization,
             COUNT(JC.JobCardID)           AS totalJobs,
             SUM(JC.Status='Completed')    AS completed,
             AVG(DATEDIFF(JC.CloseDate,JC.OpenDate)) AS avgDays
      FROM MECHANIC M
      LEFT JOIN JOB_CARD JC ON M.MechanicID=JC.MechanicID
      GROUP BY M.MechanicID ORDER BY completed DESC`
    );
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// GET /api/reports/service-popularity
router.get('/service-popularity', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT S.ServiceID, S.ServiceName,
             COUNT(JS.JSID)         AS timesUsed,
             SUM(JS.ActualCharge)   AS totalRevenue,
             AVG(JS.ActualCharge)   AS avgCharge
      FROM SERVICE S
      LEFT JOIN JOB_SERVICE JS ON S.ServiceID=JS.ServiceID
      GROUP BY S.ServiceID ORDER BY timesUsed DESC`
    );
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// GET /api/reports/dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const [[counts]] = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM CUSTOMER)                              AS customers,
        (SELECT COUNT(*) FROM VEHICLE)                               AS vehicles,
        (SELECT COUNT(*) FROM MECHANIC)                              AS mechanics,
        (SELECT COUNT(*) FROM JOB_CARD WHERE Status='Pending')       AS pendingJobs,
        (SELECT COUNT(*) FROM JOB_CARD WHERE Status='In-Progress')   AS activeJobs,
        (SELECT COUNT(*) FROM JOB_CARD WHERE Status='Completed')     AS completedJobs,
        (SELECT COALESCE(SUM(FinalAmount),0) FROM INVOICE)           AS totalRevenue,
        (SELECT COUNT(*) FROM SPARE_PART WHERE QuantityInStock<=ReorderLevel) AS lowStockParts
    `);
    res.json({ success: true, data: counts });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

module.exports = router;
