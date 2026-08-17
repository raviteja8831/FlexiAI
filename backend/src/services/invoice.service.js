const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const Invoice = require('../models/Invoice');

const invoiceDir = path.join(__dirname, '../../uploads/invoices');
if (!fs.existsSync(invoiceDir)) fs.mkdirSync(invoiceDir, { recursive: true });

async function generateInvoiceNumber() {
  const year = new Date().getFullYear();
  const count = await Invoice.count();
  return `INV-${year}-${String(count + 1).padStart(5, '0')}`;
}

function renderPdf(invoice, booking, place) {
  return new Promise((resolve, reject) => {
    const filename = `${invoice.invoice_number}.pdf`;
    const filePath = path.join(invoiceDir, filename);
    const doc = new PDFDocument({ margin: 50 });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    doc.fontSize(20).fillColor('#1967D2').text('FlexieAI', { continued: false });
    doc.fontSize(10).fillColor('#5F6368').text('Outdoor Advertising Space Booking');
    doc.moveDown(1.5);

    doc.fontSize(14).fillColor('#000').text(`Invoice ${invoice.invoice_number}`);
    doc.fontSize(10).fillColor('#5F6368').text(`Date: ${invoice.invoice_date}`);
    doc.moveDown();

    doc.fontSize(11).fillColor('#000').text(`Place: ${place.title}`);
    doc.text(`Booking dates: ${booking.start_date} to ${booking.end_date} (${booking.total_days} day(s))`);
    doc.moveDown();

    doc.moveTo(50, doc.y).lineTo(550, doc.y).strokeColor('#E1E5EA').stroke();
    doc.moveDown();

    const row = (label, value) => { doc.fontSize(11).text(label, 50, doc.y, { continued: true, width: 400 }); doc.text(value, { align: 'right' }); };
    row('Subtotal', `Rs. ${Number(invoice.subtotal_amount).toLocaleString('en-IN')}`);
    row('Platform commission (owner-side)', `Rs. ${Number(invoice.commission_amount).toLocaleString('en-IN')}`);
    row('Tax', `Rs. ${Number(invoice.tax_amount).toLocaleString('en-IN')}`);
    doc.moveDown(0.5);
    doc.fontSize(13).fillColor('#1967D2').text('Total Paid', 50, doc.y, { continued: true, width: 400 });
    doc.text(`Rs. ${Number(invoice.total_amount).toLocaleString('en-IN')}`, { align: 'right' });

    doc.moveDown(2);
    doc.fontSize(9).fillColor('#5F6368').text('This is a system-generated invoice.', { align: 'center' });

    doc.end();
    stream.on('finish', () => resolve(`/uploads/invoices/${filename}`));
    stream.on('error', reject);
  });
}

// Called once a booking's payment succeeds — this is the customer's receipt.
async function createInvoiceForBooking(booking, place, paymentId) {
  const invoiceNumber = await generateInvoiceNumber();
  const invoice = await Invoice.create({
    booking_id: booking.id, payment_id: paymentId || null, invoice_number: invoiceNumber,
    customer_id: booking.customer_id, owner_id: place.owner_id,
    subtotal_amount: booking.subtotal_amount, commission_amount: booking.commission_amount,
    tax_amount: 0, total_amount: booking.total_amount, invoice_date: new Date().toISOString().slice(0, 10),
  });

  try {
    const pdfUrl = await renderPdf(invoice, booking, place);
    await invoice.update({ pdf_url: pdfUrl });
  } catch (err) {
    console.error('[invoice] PDF generation failed:', err.message);
  }

  return invoice;
}

module.exports = { createInvoiceForBooking };
