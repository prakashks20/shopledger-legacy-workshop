'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var support = require('../test-support/ui');
var makeUi = support.makeUi;
var loadOneProduct = support.loadOneProduct;

test('checkout shows a loading state and ignores repeated clicks while pending', function () {
  var ui = makeUi();
  loadOneProduct(ui);
  ui.window.stepQty(1, 1);

  ui.document.getElementById('place').onclick();
  var placeButton = ui.document.getElementById('place');
  assert.equal(placeButton.disabled, true);
  assert.equal(placeButton.getAttribute('aria-busy'), 'true');
  assert.match(placeButton.textContent, /placing order/i);
  assert.match(placeButton.innerHTML, /spinner|loading|progress/i);

  ui.document.getElementById('place').onclick();

  assert.equal(ui.requests.filter(function (request) {
    return request.method === 'POST' && request.url === '/api/orders';
  }).length, 1);
});

test('checkout success clears the loading state', function () {
  var ui = makeUi();
  loadOneProduct(ui);
  ui.window.stepQty(1, 1);
  ui.document.getElementById('place').onclick();
  var checkout = ui.latestRequest('POST', '/api/orders');
  checkout.respond(201, { id: 1, total: 52.55 });

  assert.equal(ui.document.getElementById('place').disabled, false);
  assert.match(ui.document.getElementById('place').textContent, /place order/i);
});
