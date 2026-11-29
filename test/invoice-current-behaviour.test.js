var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

test('invoice uses the checkout HSN slab and matches its total', function () {
  var items = [{ id: 1, name: 'Rice', hsn: '1006', price: 1000, qty: 1 }];
  var checkout = pricing.computeTotals(items, '');
  var printed = invoice.computeInvoiceFigures({ items: items });

  assert.equal(checkout.tax, 50);
  assert.equal(checkout.total, 1050);
  assert.equal(printed.tax, checkout.tax);
  assert.equal(printed.cgst, checkout.cgst);
  assert.equal(printed.sgst, checkout.sgst);
  assert.equal(printed.total, checkout.total);
  assert.equal(printed.rows[0].gstPercent, 5);
  assert.equal(printed.rows[0].lineTax, checkout.lines[0].tax);
});

test('invoice applies the checkout coupon before calculating GST', function () {
  var items = [{ id: 2, name: 'Tea', hsn: '0902', price: 1000, qty: 1 }];
  var checkout = pricing.computeTotals(items, 'FLAT50');
  var printed = invoice.computeInvoiceFigures({ items: items, coupon: 'FLAT50' });

  assert.equal(checkout.discount, 50);
  assert.equal(checkout.tax, 171);
  assert.equal(checkout.total, 1121);
  assert.equal(printed.discount, 50);
  assert.equal(printed.tax, checkout.tax);
  assert.equal(printed.total, checkout.total);
});

test('invoice preserves an explicit zero GST rate', function () {
  var items = [{ id: 3, name: 'Exempt item', hsn: '0000', gstRate: 0, price: 100, qty: 1 }];
  var checkout = pricing.computeTotals(items, '');
  var printed = invoice.computeInvoiceFigures({ items: items });

  assert.equal(checkout.tax, 0);
  assert.equal(checkout.total, 100);
  assert.equal(printed.rows[0].gstPercent, 0);
  assert.equal(printed.tax, checkout.tax);
  assert.equal(printed.total, checkout.total);
});

test('invoice render matches the recorded checkout total without a reconciliation warning', function () {
  var order = {
    id: 7001,
    date: '2026-11-29',
    items: [{ id: 1, name: 'Rice', hsn: '1006', price: 1000, qty: 1 }],
    subtotal: 1000,
    discount: 0,
    tax: 50,
    total: 1050
  };
  var html = invoice.render(order);

  assert.match(html, /Invoice Total<\/td><td class="r">[^<]*1050\.00/);
  assert.doesNotMatch(html, /differs from Order Ledger recorded total/);
});
