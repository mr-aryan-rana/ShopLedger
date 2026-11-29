var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

// Synthetic fixtures model the requested order scenarios, not database records.
// Stored-style lines rely on HSN; gstRate is deliberately absent (undefined).
var cases = [
  {
    name: '#1001 invoice uses HSN-only 5% and 12% lines',
    id: 1001,
    coupon: '',
    items: [
      { id: 1, name: 'Rice', sku: 'RICE', price: 200, qty: 2, hsn: '1006', gstRate: undefined },
      { id: 2, name: 'Ghee', sku: 'GHEE', price: 200, qty: 1, hsn: '0405', gstRate: undefined }
    ],
    invoiceTotals: [600, 0, 44, 22, 22, 644],
    lineGross: [400, 200],
    lineTax: [20, 24],
    pricingTotals: [600, 0, 44, 22, 22, 644]
  },
  {
    name: '#1002 invoice applies SAVE10 before GST',
    id: 1002,
    coupon: 'SAVE10',
    items: [
      { id: 1, name: 'Rice', sku: 'RICE', price: 200, qty: 4, hsn: '1006', gstRate: undefined },
      { id: 2, name: 'Ghee', sku: 'GHEE', price: 200, qty: 1, hsn: '0405', gstRate: undefined }
    ],
    invoiceTotals: [1000, 100, 57.6, 28.8, 28.8, 957.6],
    lineGross: [800, 200],
    lineTax: [36, 21.6],
    pricingTotals: [1000, 100, 57.6, 28.8, 28.8, 957.6]
  },
  {
    name: '#1004 invoice caps SAVE10 on INR 2240 at INR 150',
    id: 1004,
    coupon: 'SAVE10',
    items: [
      { id: 1, name: 'Rice', sku: 'RICE', price: 200, qty: 10, hsn: '1006', gstRate: undefined },
      { id: 2, name: 'Ghee', sku: 'GHEE', price: 240, qty: 1, hsn: '0405', gstRate: undefined }
    ],
    invoiceTotals: [2240, 150, 120.17, 60.09, 60.08, 2210.17],
    lineGross: [2000, 240],
    lineTax: [93.3, 26.87],
    pricingTotals: [2240, 150, 120.17, 60.09, 60.08, 2210.17]
  },
  {
    name: 'CURRENT BEHAVIOUR: #1008 all 18% lines without coupon match checkout',
    id: 1008,
    coupon: '',
    items: [
      { id: 3, name: 'Tea', sku: 'TEA', price: 100, qty: 3, hsn: '0902', gstRate: undefined },
      { id: 4, name: 'Coffee', sku: 'COFFEE', price: 200, qty: 1, hsn: '0901', gstRate: undefined }
    ],
    invoiceTotals: [500, 0, 90, 45, 45, 590],
    lineGross: [300, 200],
    lineTax: [54, 36],
    pricingTotals: [500, 0, 90, 45, 45, 590]
  }
];

cases.forEach(function (fixture) {
  test(fixture.name, function () {
    var order = { id: fixture.id, items: fixture.items, coupon: fixture.coupon };
    var billed = pricing.computeTotals(order.items, order.coupon);
    var actual = invoice.computeInvoiceFigures(order);
    var expected = fixture.invoiceTotals;

    // Pin invoice totals and every row, including its current GST breakdown.
    assert.deepStrictEqual(actual, {
      subtotal: expected[0],
      discount: expected[1],
      tax: expected[2],
      cgst: expected[3],
      sgst: expected[4],
      total: expected[5],
      rows: fixture.items.map(function (item, index) {
        return {
          name: item.name,
          sku: item.sku,
          hsn: item.hsn,
          qty: item.qty,
          price: item.price,
          gstPercent: fixture.id === 1008 ? 18 : [5, 12][index],
          line: fixture.lineGross[index],
          lineTax: fixture.lineTax[index]
        };
      })
    });

    // Independent literal expectations preserve the checkout comparison too.
    assert.deepStrictEqual(
      [billed.subtotal, billed.discount, billed.tax, billed.cgst, billed.sgst, billed.total],
      fixture.pricingTotals
    );
    assert.deepStrictEqual(
      billed.lines.map(function (line) { return line.gstPercent; }),
      fixture.id === 1008 ? [18, 18] : [5, 12]
    );
  });
});

test('invoice matches checkout HSN GST and capped pre-tax coupon discount', function () {
  var order = { id: 1004, items: cases[2].items, coupon: 'SAVE10' };
  var billed = pricing.computeTotals(order.items, order.coupon);
  order.total = billed.total;
  var actual = invoice.computeInvoiceFigures(order);

  assert.deepStrictEqual(
    [actual.subtotal, actual.discount, actual.tax, actual.cgst, actual.sgst, actual.total],
    [billed.subtotal, billed.discount, billed.tax, billed.cgst, billed.sgst, billed.total]
  );
  assert.strictEqual(actual.discount, 150);
  assert.deepStrictEqual(
    actual.rows.map(function (row) { return [row.gstPercent, row.lineTax]; }),
    [[5, 93.3], [12, 26.87]]
  );
  assert.strictEqual(invoice.render(order).includes('Accountant Reconciliation Notice:'), false);
});
