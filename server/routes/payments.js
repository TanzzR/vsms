// routes/payments.js
const router = require('express').Router();
const db     = require('../db');

// GET /api/payments
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT P.*, I.FinalAmount AS InvoiceTotal, I.PayStatus,
             CONCAT(C.FirstName,' ',C.LastName) AS CustomerName
      FROM PAYMENT P
      JOIN INVOICE I ON P.InvoiceID=I.InvoiceID
      JOIN JOB_CARD JC ON I.JobCardID=JC.JobCardID
      JOIN VEHICLE V ON JC.VehicleID=V.VehicleID
      JOIN CUSTOMER C ON V.CustomerID=C.CustomerID
      ORDER BY P.PayDate DESC`
    );
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

// POST /api/payments  — record a payment against an invoice
router.post('/', async (req, res) => {
  try {
    const { invoiceId, amountPaid, payMode, transactionRef } = req.body;
    if (!invoiceId || !amountPaid || !payMode) {
      return res.status(400).json({ success: false, error: 'invoiceId, amountPaid, payMode required' });
    }
    const [[inv]] = await db.query('SELECT * FROM INVOICE WHERE InvoiceID=?', [invoiceId]);
    if (!inv) return res.status(404).json({ success: false, error: 'Invoice not found' });

    const [result] = await db.query(
      'INSERT INTO PAYMENT (InvoiceID,PayDate,AmountPaid,PayMode,TransactionRef) VALUES (?,CURRENT_TIMESTAMP,?,?,?)',
      [invoiceId, amountPaid, payMode, transactionRef||null]
    );

    // Update invoice status
    const [[totalPaid]] = await db.query(
      'SELECT SUM(AmountPaid) AS paid FROM PAYMENT WHERE InvoiceID=?', [invoiceId]
    );
    const newStatus = totalPaid.paid >= inv.FinalAmount ? 'Paid' : 'Partial';
    await db.query('UPDATE INVOICE SET PayStatus=? WHERE InvoiceID=?', [newStatus, invoiceId]);

    res.status(201).json({
      success: true, message: 'Payment recorded',
      data: { PaymentID: result.insertId, invoiceStatus: newStatus }
    });
  } catch (err) { res.status(500).json({ success: false, error: err.message }); }
});

module.exports = router;
