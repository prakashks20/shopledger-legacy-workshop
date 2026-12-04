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

test('the same settlement request key records one payment', async function () {
  var db = fixture();
  await withAppDb(db, async function (request) {
    var payload = { amount: '25.00', mode: 'upi', idempotencyKey: 'settlement-1' };
    var first = await request('POST', '/customers/1/settle', payload);
    var retry = await request('POST', '/customers/1/settle', payload);

    assert.equal(first.status, 201);
    assert.equal(retry.status, 201);
    assert.equal(db.settlements.length, 1);
    assert.equal(db.customers[0].totalSettled, 25);
  });
});
