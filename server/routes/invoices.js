// routes/invoices.js
const router = require('express').Router();
const db     = require('../db');

// GET /api/invoices
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT I.*,
             JC.Status AS JobStatus,
             V.RegNumber, CONCAT(V.Make,' ',V.Model) AS VehicleModel,
             CONCAT(C.FirstName,' ',C.LastName)       AS CustomerName,
             C.Phone
      FROM   INVOICE I
      JOIN   JOB_CARD JC ON I.JobCardID  = JC.JobCardID
      JOIN   VEHICLE  V  ON JC.VehicleID = V.VehicleID
      JOIN   CUSTOMER C  ON V.CustomerID = C.CustomerID
      ORDER BY I.IssueDate DESC`
    );
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// GET /api/invoices/:id  (full invoice with line items)
router.get('/:id', async (req, res) => {
  try {
    const [[inv]] = await db.query(`
      SELECT I.*,
             CONCAT(C.FirstName,' ',C.LastName) AS CustomerName,
             C.Phone, C.Address, C.City,
             V.RegNumber, CONCAT(V.Make,' ',V.Model) AS Vehicle, V.Year, V.FuelType
      FROM INVOICE I
      JOIN JOB_CARD JC ON I.JobCardID=JC.JobCardID
      JOIN VEHICLE  V  ON JC.VehicleID=V.VehicleID
      JOIN CUSTOMER C  ON V.CustomerID=C.CustomerID
      WHERE I.InvoiceID=?`, [req.params.id]
    );
    if (!inv) return res.status(404).json({ success: false, error: 'Invoice not found' });

    const [services] = await db.query(`
      SELECT JS.ActualCharge, S.ServiceName FROM JOB_SERVICE JS
      JOIN SERVICE S ON JS.ServiceID=S.ServiceID WHERE JS.JobCardID=?`, [inv.JobCardID]
    );
    const [parts] = await db.query(`
      SELECT PU.QuantityUsed, PU.UnitPrice, SP.PartName FROM PARTS_USED PU
      JOIN SPARE_PART SP ON PU.PartID=SP.PartID WHERE PU.JobCardID=?`, [inv.JobCardID]
    );
    const [payments] = await db.query(
      'SELECT * FROM PAYMENT WHERE InvoiceID=? ORDER BY PayDate', [req.params.id]
    );
    res.json({ success: true, data: { ...inv, services, parts, payments } });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// POST /api/invoices  — generate invoice for a completed job card
router.post('/', async (req, res) => {
  try {
    const { jobCardId, taxRate = 18, discount = 0, payMode } = req.body;
    if (!jobCardId) return res.status(400).json({ success: false, error: 'jobCardId required' });

    // Must be completed
    const [[jc]] = await db.query('SELECT Status FROM JOB_CARD WHERE JobCardID=?', [jobCardId]);
    if (!jc) return res.status(404).json({ success: false, error: 'Job card not found' });
    if (jc.Status !== 'Completed') {
      return res.status(400).json({ success: false, error: 'Job card must be Completed before invoicing' });
    }

    // Check duplicate invoice
    const [[existInv]] = await db.query('SELECT InvoiceID FROM INVOICE WHERE JobCardID=?', [jobCardId]);
    if (existInv) return res.status(409).json({ success: false, error: 'Invoice already generated for this job card' });

    // Calculate totals
    const [[svcs]] = await db.query(
      'SELECT COALESCE(SUM(ActualCharge),0) AS svcTotal FROM JOB_SERVICE WHERE JobCardID=?', [jobCardId]
    );
    const [[pts]] = await db.query(
      'SELECT COALESCE(SUM(QuantityUsed * UnitPrice),0) AS partsTotal FROM PARTS_USED WHERE JobCardID=?', [jobCardId]
    );
    const totalAmount = parseFloat(svcs.svcTotal) + parseFloat(pts.partsTotal);
    const taxAmount   = totalAmount * taxRate / 100;
    const finalAmount = totalAmount + taxAmount - discount;

    const [result] = await db.query(
      `INSERT INTO INVOICE (JobCardID,IssueDate,TotalAmount,TaxRate,TaxAmount,Discount,FinalAmount,PayStatus)
       VALUES (?,CURRENT_TIMESTAMP,?,?,?,?,?,'Paid')`,
      [jobCardId, totalAmount, taxRate, taxAmount, discount, finalAmount]
    );

    // Record payment if payMode provided
    if (payMode) {
      await db.query(
        'INSERT INTO PAYMENT (InvoiceID,PayDate,AmountPaid,PayMode) VALUES (?,CURRENT_TIMESTAMP,?,?)',
        [result.insertId, finalAmount, payMode]
      );
    }

    res.status(201).json({
      success: true, message: 'Invoice generated',
      data: { InvoiceID: result.insertId, totalAmount, taxAmount, discount, finalAmount }
    });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// PATCH /api/invoices/:id/status
router.patch('/:id/status', async (req, res) => {
  try {
    const { payStatus } = req.body;
    if (!['Pending','Partial','Paid'].includes(payStatus)) {
      return res.status(400).json({ success: false, error: 'payStatus must be Pending | Partial | Paid' });
    }
    await db.query('UPDATE INVOICE SET PayStatus=? WHERE InvoiceID=?', [payStatus, req.params.id]);
    res.json({ success: true, message: `Invoice payment status → ${payStatus}` });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

module.exports = router;
