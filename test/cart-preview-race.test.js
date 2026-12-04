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

test('coupon feedback stays hidden while a coupon is selected with an empty cart', function () {
  var ui = makeUi();
  var feedback = ui.document.getElementById('coupon-feedback');
  ui.document.getElementById('coupon').value = 'WELCOME';

  ui.document.getElementById('coupon').oninput();

  assert.equal(feedback.hidden, true);
  assert.equal(feedback.textContent, '');
  assert.equal(ui.requests.filter(function (request) {
    return request.method === 'POST' && request.url === '/api/pricing/preview';
  }).length, 0);
});

test('coupon feedback appears after a preview returns for a cart with products', function () {
  var ui = makeUi();
  loadOneProduct(ui);
  ui.window.stepQty(1, 1);
  ui.document.getElementById('coupon').value = 'WELCOME';
  ui.document.getElementById('coupon').oninput();
  var preview = ui.latestRequest('POST', '/api/pricing/preview');
  var feedback = ui.document.getElementById('coupon-feedback');

  assert.equal(feedback.hidden, true);
  preview.respond(200, {
    totals: { subtotal: 50.05, discount: 2.5, tax: 2.38, total: 49.93 },
    couponStatus: { valid: true }
  });

  assert.equal(feedback.hidden, false);
  assert.match(feedback.textContent, /promo applied/i);
});
