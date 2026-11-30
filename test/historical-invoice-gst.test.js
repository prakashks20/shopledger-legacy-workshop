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

test('invoice GST remains the rate captured when the order was billed', function () {
  var savedOrder = {
    id: 7,
    items: [{ id: 1, name: 'Rice', hsn: '1006', price: 100, qty: 1, gstRate: 0.12 }],
    coupon: ''
  };

  assert.equal(invoice.computeInvoiceFigures(savedOrder).rows[0].gstPercent, 12);
});
