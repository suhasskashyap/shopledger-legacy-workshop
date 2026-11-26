var test = require('node:test');
var assert = require('node:assert/strict');

var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');
var reports = require('../lib/reports');

function makeOrder(items, coupon) {
  var totals = pricing.computeTotals(items, coupon);
  return { id: 42, date: '2026-11-26', customer: 'Characterization Customer', status: 'completed', items: items, coupon: coupon, subtotal: totals.subtotal, discount: totals.discount, tax: totals.tax, total: totals.total };
}

test('invoice uses the HSN GST slabs used at billing', function () {
  var items = [{ id: 1, name: 'Rice', price: 100, qty: 1, hsn: '1006' }, { id: 2, name: 'Ghee', price: 100, qty: 1, hsn: '0405' }, { id: 3, name: 'Tea', price: 100, qty: 1, hsn: '0902' }];
  var figures = invoice.computeInvoiceFigures(makeOrder(items, ''));
  assert.deepEqual(figures.rows.map(function (row) { return row.gstPercent; }), [5, 12, 18]);
  assert.equal(figures.tax, 35);
  assert.equal(figures.total, 335);
});

test('invoice applies coupons before calculating GST, as billing does', function () {
  var items = [{ id: 1, name: 'Rice bulk pack', price: 600, qty: 1, hsn: '1006' }, { id: 2, name: 'Tea bulk pack', price: 400, qty: 1, hsn: '0902' }];
  var figures = invoice.computeInvoiceFigures(makeOrder(items, 'WELCOME'));
  assert.equal(figures.discount, 50);
  assert.equal(figures.tax, 96.9);
  assert.equal(figures.total, 1046.9);
});

test('invoice accepts decimal GST rates consistently with billing', function () {
  var figures = invoice.computeInvoiceFigures(makeOrder([{ id: 1, name: 'Five percent item', price: 100, qty: 1, gstRate: 0.05 }], ''));
  assert.equal(figures.rows[0].gstPercent, 5);
  assert.equal(figures.tax, 5);
  assert.equal(figures.total, 105);
});

test('reconciliation matches an invoice to its billed order', function () {
  var order = makeOrder([{ id: 1, name: 'Rice', price: 100, qty: 1, hsn: '1006' }, { id: 2, name: 'Tea', price: 100, qty: 1, hsn: '0902' }], '');
  var result = reports.getGstReconciliation({ orders: [order] });
  assert.equal(result.mismatchCount, 0);
  assert.equal(result.totalDelta, 0);
});
