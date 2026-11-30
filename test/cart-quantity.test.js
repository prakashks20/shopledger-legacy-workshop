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

test('checkout and preview reject missing, nonnumeric, nonpositive, and noninteger quantities', async function () {
  var db = fixture();
  await withAppDb(db, async function (request) {
    var invalidQuantities = [undefined, 0, -1, 1.5, true, [1], '', 'not-a-number'];
    for (var i = 0; i < invalidQuantities.length; i++) {
      var qty = invalidQuantities[i];
      var preview = await request('POST', '/pricing/preview', { items: [{ id: 1, qty: qty }] });
      var checkout = await request('POST', '/orders', {
        items: [{ id: 1, qty: qty }],
        idempotencyKey: 'invalid-qty-' + i
      });

      assert.equal(preview.status, 400, 'preview should reject ' + JSON.stringify(qty));
      assert.equal(checkout.status, 400, 'checkout should reject ' + JSON.stringify(qty));
    }
    assert.equal(db.orders.length, 0);
    assert.equal(db.products[0].stock, 10);
  });
});
