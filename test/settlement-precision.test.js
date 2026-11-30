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

test('settlement receipts and account credits agree at paisa precision', function () {
  var db = fixture();
  var result = ledger.recordSettlement(db, 1, 0.004, 'upi');

  assert.equal(result.ok, false);
  assert.equal(db.settlements.length, 0);
  assert.equal(db.customers[0].totalSettled, 0);
});
