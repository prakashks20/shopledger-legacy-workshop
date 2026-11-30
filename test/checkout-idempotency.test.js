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

test('the same checkout idempotency key creates one order, charge, and stock reservation', async function () {
  var db = fixture();
  db.customers[0].creditLimit = 1000;
  await withAppDb(db, async function (request) {
    var payload = { items: [{ id: 1, qty: 1 }], customerId: 1, paymentMode: 'khata', idempotencyKey: 'checkout-1' };
    var first = await request('POST', '/orders', payload);
    var retry = await request('POST', '/orders', payload);

    assert.equal(first.status, 201);
    assert.equal(retry.status, 201);
    assert.equal(db.orders.length, 1);
    assert.equal(db.customers[0].totalBilled, first.body.total);
    assert.equal(db.products[0].stock, 9);
  });
});
