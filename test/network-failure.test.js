'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var support = require('../test-support/ui');
var makeUi = support.makeUi;
var loadOneProduct = support.loadOneProduct;

test('network failure on checkout displays an actionable error', function () {
  var ui = makeUi();
  loadOneProduct(ui);
  ui.window.stepQty(1, 1);
  ui.document.getElementById('place').onclick();
  var checkout = ui.latestRequest('POST', '/api/orders');

  assert.equal(typeof checkout.onerror, 'function');
  checkout.onerror();
  assert.match(ui.document.getElementById('msg').textContent, /network|connection|timed out/i);
  assert.equal(ui.document.getElementById('place').disabled, false);
  assert.match(ui.document.getElementById('place').textContent, /place order/i);
});

test('network failure on settlement displays an actionable error', function () {
  var ui = makeUi();
  ui.document.getElementById('settle-customer').value = '1';
  ui.document.getElementById('settle-amount').value = '25.00';
  ui.document.getElementById('btn-record-settlement').onclick();
  var settlement = ui.latestRequest('POST', '/api/customers/1/settle');

  assert.equal(typeof settlement.onerror, 'function');
  settlement.onerror();
  assert.match(ui.document.getElementById('khata-msg').textContent, /network|connection|timed out/i);
  assert.equal(ui.document.getElementById('btn-record-settlement').disabled, false);
  assert.match(ui.document.getElementById('btn-record-settlement').textContent, /record payment settlement/i);
});

test('network timeout on checkout displays an actionable error', function () {
  var ui = makeUi();
  loadOneProduct(ui);
  ui.window.stepQty(1, 1);
  ui.document.getElementById('place').onclick();
  var checkout = ui.latestRequest('POST', '/api/orders');

  assert.equal(typeof checkout.ontimeout, 'function');
  checkout.ontimeout();
  assert.match(ui.document.getElementById('msg').textContent, /network|connection|timed out/i);
  assert.equal(ui.document.getElementById('place').disabled, false);
  assert.equal(ui.document.getElementById('place').getAttribute('aria-busy'), 'false');
});
