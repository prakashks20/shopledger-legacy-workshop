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

test('staff can transition a pending order to dispatched', async function () {
  var db = fixture();
  db.orders.push({ id: 1, status: 'pending', items: [{ id: 1, qty: 1 }] });
  await withAppDb(db, async function (request) {
    var response = await request('POST', '/orders/1/dispatch', {});

    assert.equal(response.status, 200);
    assert.equal(response.body.status, 'dispatched');
    assert.equal(db.orders[0].status, 'dispatched');
  });
});
