'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var support = require('../test-support/bug-regressions');
var fixture = support.fixture;
var withAppDb = support.withAppDb;
var store = support.store;
var pricing = support.pricing;
var ledger = support.ledger;
var invoice = support.invoice;
var fs = support.fs;
var path = support.path;

test('explicit catalog GST rate is retained in preview and checkout order lines', async function () {
  var db = fixture();
  await withAppDb(db, async function (request) {
    var preview = await request('POST', '/pricing/preview', { items: [{ id: 1, qty: 1 }] });
    var checkout = await request('POST', '/orders', { items: [{ id: 1, qty: 1 }], idempotencyKey: 'explicit-gst' });

    assert.equal(preview.body.totals.lines[0].gstPercent, 12);
    assert.equal(checkout.status, 201);
    assert.equal(checkout.body.items[0].gstRate, 0.12);
    assert.equal(checkout.body.tax, preview.body.totals.tax);
  });
});
