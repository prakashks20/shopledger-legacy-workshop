'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var support = require('../test-support/ui');
var makeUi = support.makeUi;
var loadOneProduct = support.loadOneProduct;

test('settlement shows a loading state and ignores repeated clicks while pending', function () {
  var ui = makeUi();
  ui.document.getElementById('settle-customer').value = '1';
  ui.document.getElementById('settle-amount').value = '25.00';

  ui.document.getElementById('btn-record-settlement').onclick();
  var settlementButton = ui.document.getElementById('btn-record-settlement');
  assert.equal(settlementButton.disabled, true);
  assert.equal(settlementButton.getAttribute('aria-busy'), 'true');
  assert.match(settlementButton.textContent, /recording settlement/i);
  assert.match(settlementButton.innerHTML, /spinner|loading|progress/i);

  ui.document.getElementById('btn-record-settlement').onclick();

  assert.equal(ui.requests.filter(function (request) {
    return request.method === 'POST' && request.url === '/api/customers/1/settle';
  }).length, 1);
});

test('settlement success clears the loading state', function () {
  var ui = makeUi();
  ui.document.getElementById('settle-customer').value = '1';
  ui.document.getElementById('settle-amount').value = '25.00';
  ui.document.getElementById('btn-record-settlement').onclick();
  var settlement = ui.latestRequest('POST', '/api/customers/1/settle');
  settlement.respond(201, { customer: { name: 'Meera', balance: 25 } });

  assert.equal(ui.document.getElementById('btn-record-settlement').disabled, false);
  assert.equal(ui.document.getElementById('btn-record-settlement').getAttribute('aria-busy'), 'false');
  assert.match(ui.document.getElementById('btn-record-settlement').textContent, /record payment settlement/i);
});
