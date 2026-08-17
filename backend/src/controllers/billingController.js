const Invoice = require('../models/Invoice');
const OwnerPlace = require('../models/OwnerPlace');
const Booking = require('../models/Booking');

const INVOICE_INCLUDE = [
  { model: Booking, as: 'booking', include: [{ model: OwnerPlace, as: 'place', attributes: ['id', 'title'] }] },
];

exports.getMyInvoices = async (req, res) => {
  try {
    const where = req.user.role === 'owner' ? { owner_id: req.user.id } : { customer_id: req.user.id };
    const invoices = await Invoice.findAll({ where, include: INVOICE_INCLUDE, order: [['created_at', 'DESC']] });
    res.json({ success: true, invoices });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch invoices' });
  }
};

exports.getOne = async (req, res) => {
  try {
    const invoice = await Invoice.findByPk(req.params.id, { include: INVOICE_INCLUDE });
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
    const isParty = invoice.customer_id === req.user.id || invoice.owner_id === req.user.id;
    if (!isParty && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Access denied' });
    res.json({ success: true, invoice });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch invoice' });
  }
};
