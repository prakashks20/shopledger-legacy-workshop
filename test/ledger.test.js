'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var ledger = require('../lib/ledger');

function meeraDb() {
  return {
    nextSettlementId: 1,
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200
    }],
    settlements: []
  };
}

test('recording a numeric settlement updates totals and balance accurately', function () {
  var db = meeraDb();
  var result = ledger.recordSettlement(db, 1, 500, 'upi');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.equal(db.settlements.length, 1);
});

test('settlement rounds decimal cents, records defaults, and prepends to settlement history', function () {
  var db = meeraDb();
  db.settlements.push({ id: 10, amount: 10 });
  db.nextSettlementId = 11;

  var result = ledger.recordSettlement(db, 1, '0.105');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1200.11);
  assert.equal(result.customer.balance, 1231.9);
  assert.equal(result.settlement.amount, 0.11);
  assert.equal(result.settlement.mode, 'upi');
  assert.equal(result.settlement.note, 'Khata settlement');
  assert.equal(result.settlement.id, 11);
  assert.equal(db.settlements[0], result.settlement);
});

test('recording a settlement amount sent as a numeric string preserves numeric ledger totals', function () {
  var db = meeraDb();
  var result = ledger.recordSettlement(db, 1, '500', 'upi');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('settlement rejects zero, negative, missing, blank, nonnumeric, and infinite amounts without changing ledger', function () {
  [0, -1, undefined, null, '', '  ', 'not-a-number', Infinity, 0.001, true, false, []].forEach(function (amount) {
    var db = meeraDb();
    var before = Object.assign({}, db.customers[0]);
    var result = ledger.recordSettlement(db, 1, amount, 'cash');

    assert.equal(result.ok, false, 'amount ' + String(amount) + ' should be rejected');
    assert.deepEqual(db.customers[0], before);
    assert.equal(db.settlements.length, 0);
  });
});

test('a numeric string total already stored in the customer record remains numeric after settlement', function () {
  var db = meeraDb();
  db.customers[0].totalSettled = '1200';
  var result = ledger.recordSettlement(db, 1, 500, 'cash');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
});

test('Khata listing recovers a concatenated stored total from settlement history', function () {
  var db = meeraDb();
  db.customers[0].totalSettled = '1200500';
  db.settlements = [
    { id: 501, customerId: 1, amount: 700 },
    { id: 503, customerId: 1, amount: 500 },
    { id: 505, customerId: 1, amount: 500 }
  ];

  var customer = ledger.listCustomers(db)[0];

  assert.equal(customer.totalSettled, 1700);
  assert.equal(customer.balance, 732.01);
});

test('new settlement repairs a concatenated stored total before adding its payment', function () {
  var db = meeraDb();
  db.customers[0].totalSettled = '1200500';
  db.settlements = [
    { id: 501, customerId: 1, amount: 700 },
    { id: 503, customerId: 1, amount: 500 },
    { id: 505, customerId: 1, amount: 500 }
  ];

  var result = ledger.recordSettlement(db, 1, 500, 'upi');

  assert.equal(result.customer.totalSettled, 2200);
  assert.equal(result.customer.balance, 232.01);
});

test('settlement may exceed the outstanding balance and reports the resulting customer credit', function () {
  var db = meeraDb();
  var result = ledger.recordSettlement(db, 1, 1500, 'cash');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 2700);
  assert.equal(result.customer.balance, -267.99);
});

test('settlement fails for an unknown customer without creating an entry', function () {
  var db = meeraDb();
  var result = ledger.recordSettlement(db, 999, 500, 'cash');

  assert.equal(result.ok, false);
  assert.equal(db.settlements.length, 0);
  assert.equal(db.customers[0].totalSettled, 1200);
});

test('settlement creates the history array when it is missing', function () {
  var db = meeraDb();
  delete db.settlements;
  var result = ledger.recordSettlement(db, 1, 1, 'cash');

  assert.equal(result.ok, true);
  assert.equal(db.settlements.length, 1);
  assert.equal(db.settlements[0], result.settlement);
});

test('customer listing calculates balances from opening, billed, and settled totals', function () {
  var db = meeraDb();

  assert.equal(ledger.listCustomers(db)[0].balance, 1232.01);
});

test('Khata charge within credit limit updates billed total and balance', function () {
  var db = meeraDb();
  db.customers[0].creditLimit = 1300;
  var result = ledger.chargeOrderToKhata(db, 1, 67.99);

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalBilled, 2050);
  assert.equal(result.customer.balance, 1300);
});

test('Khata charge above credit limit fails without changing customer totals', function () {
  var db = meeraDb();
  db.customers[0].creditLimit = 1300;
  var before = Object.assign({}, db.customers[0]);
  var result = ledger.chargeOrderToKhata(db, 1, 68);

  assert.equal(result.ok, false);
  assert.deepEqual(db.customers[0], before);
});

test('reversing a Khata order debit reduces billed total and recalculates the balance', function () {
  var db = meeraDb();
  ledger.reverseOrderDebit(db, 1, 500);

  assert.equal(db.customers[0].totalBilled, 1482.01);
  assert.equal(db.customers[0].balance, 732.01);
});
