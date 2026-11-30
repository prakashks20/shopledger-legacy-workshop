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

test('checkout rejects zero quantity and preview applies the same quantity rule', async function () {
  var db = fixture();
  await withAppDb(db, async function (request) {
    var preview = await request('POST', '/pricing/preview', { items: [{ id: 1, qty: 0 }] });
    var checkout = await request('POST', '/orders', { items: [{ id: 1, qty: 0 }], idempotencyKey: 'zero-qty' });

    assert.equal(preview.status, 400);
    assert.equal(checkout.status, 400);
    assert.equal(db.orders.length, 0);
    assert.equal(db.products[0].stock, 10);
  });
});
