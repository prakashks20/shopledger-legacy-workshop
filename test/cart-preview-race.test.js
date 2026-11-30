'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var support = require('../test-support/ui');
var makeUi = support.makeUi;
var loadOneProduct = support.loadOneProduct;

test('late preview response cannot overwrite totals for a newer cart quantity', function () {
  var ui = makeUi();
  loadOneProduct(ui);
  ui.window.stepQty(1, 1);
  var older = ui.latestRequest('POST', '/api/pricing/preview');
  ui.window.stepQty(1, 1);
  var newer = ui.latestRequest('POST', '/api/pricing/preview');

  newer.respond(200, { totals: { subtotal: 100.10, discount: 0, tax: 5, total: 105.10 } });
  older.respond(200, { totals: { subtotal: 50.05, discount: 0, tax: 2.50, total: 52.55 } });

  assert.equal(ui.document.getElementById('preview-total').textContent, '₹105.10');
});

test('late preview response cannot restore a total after the cart is cleared', function () {
  var ui = makeUi();
  loadOneProduct(ui);
  ui.window.stepQty(1, 1);
  var pendingPreview = ui.latestRequest('POST', '/api/pricing/preview');
  ui.document.getElementById('clear-cart').onclick();

  pendingPreview.respond(200, { totals: { subtotal: 50.05, discount: 0, tax: 2.50, total: 52.55 } });

  assert.equal(ui.document.getElementById('preview-total').textContent, '₹0.00');
});
