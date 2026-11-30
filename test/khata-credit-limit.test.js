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

test('a zero Khata credit limit is displayed and enforced as zero', function () {
  var db = fixture();
  var listed = ledger.listCustomers(db)[0];
  var before = Object.assign({}, db.customers[0]);
  var charge = ledger.chargeOrderToKhata(db, 1, 1);

  assert.equal(listed.creditLimit, 0);
  assert.equal(charge.ok, false);
  assert.deepEqual(db.customers[0], before);
});
