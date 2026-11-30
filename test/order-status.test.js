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

test('invalid initial order status is rejected without changing stock or customer balance', async function () {
  var db = fixture();
  db.customers[0].creditLimit = 1000;
  await withAppDb(db, async function (request) {
    var response = await request('POST', '/orders', {
      items: [{ id: 1, qty: 1 }], customerId: 1, paymentMode: 'khata', status: 'cancelled', idempotencyKey: 'invalid-status'
    });

    assert.equal(response.status, 400);
    assert.equal(db.orders.length, 0);
    assert.equal(db.products[0].reserved, 0);
    assert.equal(db.products[0].stock, 10);
    assert.equal(db.customers[0].totalBilled, 0);
  });
});
