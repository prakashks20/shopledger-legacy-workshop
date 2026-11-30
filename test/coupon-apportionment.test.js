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

test('rounded coupon line discounts sum exactly to the order discount', function () {
  var totals = pricing.computeTotals([
    { id: 1, hsn: '1006', price: 50.05, qty: 1 },
    { id: 2, hsn: '1006', price: 50.05, qty: 1 }
  ], 'WELCOME');
  var lineDiscountSum = totals.lines.reduce(function (sum, line) { return sum + line.discount; }, 0);

  assert.equal(lineDiscountSum, totals.discount);
});
