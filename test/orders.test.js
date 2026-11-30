'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var orders = require('../lib/orders');

function orderDb() {
  return {
    orders: [
      { id: 1001, date: '28/12/2021' },
      { id: 1002, date: '05/01/2022' },
      { id: 1003, date: '14/01/2022' },
      { id: 1004, date: '30/01/2022' },
      { id: 1005, date: '02/02/2022' },
      { id: 1006, date: '18/02/2022' },
      { id: 1007, date: '04/03/2022' },
      { id: 1008, date: '15/03/2022' },
      { id: 1009, date: '15/03/2022', status: 'pending', customer: 'Meera Joshi', coupon: 'SAVE' },
      { id: 1010, date: 'invalid-date', status: 'completed', customer: 'Invalid Date Order' }
    ]
  };
}

test('order history is sorted newest first by calendar date', function () {
  var result = orders.list(orderDb());

  assert.deepEqual(result.map(function (order) { return order.id; }), [
    1009, 1008, 1007, 1006, 1005, 1004, 1003, 1002, 1001, 1010
  ]);
});

test('orders on the same date retain their input order', function () {
  var result = orders.list(orderDb());
  var sameDayIds = result.filter(function (order) { return order.date === '15/03/2022'; })
    .map(function (order) { return order.id; });

  assert.deepEqual(sameDayIds, [1009, 1008]);
});

test('order history date range includes both endpoints and excludes adjacent dates', function () {
  var result = orders.list(orderDb(), { from: '2022-01-01', to: '2022-01-31' });

  assert.deepEqual(result.map(function (order) { return order.id; }), [1004, 1003, 1002]);
});

test('date range includes orders on the exact from and to dates', function () {
  var db = {
    orders: [
      { id: 1, date: '31/12/2021' },
      { id: 2, date: '01/01/2022' },
      { id: 3, date: '31/01/2022' },
      { id: 4, date: '01/02/2022' }
    ]
  };

  assert.deepEqual(orders.list(db, { from: '2022-01-01', to: '2022-01-31' })
    .map(function (order) { return order.id; }), [3, 2]);
});

test('leap day is accepted as a valid date and the following day sorts after it', function () {
  var db = { orders: [
    { id: 1, date: '29/02/2024' },
    { id: 2, date: '01/03/2024' }
  ] };

  assert.deepEqual(orders.list(db).map(function (order) { return order.id; }), [2, 1]);
  assert.deepEqual(orders.list(db, { from: '2024-02-29', to: '2024-02-29' })
    .map(function (order) { return order.id; }), [1]);
});

test('open-ended date range accepts either boundary by itself', function () {
  var db = orderDb();

  assert.deepEqual(orders.list(db, { from: '2022-03-01' }).map(function (o) { return o.id; }), [1009, 1008, 1007]);
  assert.deepEqual(orders.list(db, { to: '2022-01-31' }).map(function (o) { return o.id; }), [1004, 1003, 1002, 1001]);
});

test('an empty date range leaves all orders in newest-first order', function () {
  var result = orders.list(orderDb(), { from: '', to: '' });

  assert.deepEqual(result.map(function (order) { return order.id; }), [
    1009, 1008, 1007, 1006, 1005, 1004, 1003, 1002, 1001, 1010
  ]);
});

test('date filtering excludes malformed order dates and rejects malformed filter dates', function () {
  assert.deepEqual(orders.list(orderDb(), { from: '2022-01-01', to: '2022-01-31' })
    .map(function (order) { return order.id; }), [1004, 1003, 1002]);
  assert.deepEqual(orders.list(orderDb(), { from: '2022-02-30' }), []);
  assert.deepEqual(orders.list(orderDb(), { to: 'not-a-date' }), []);
});

test('status, search, and date filters combine without losing chronological ordering', function () {
  var result = orders.list(orderDb(), {
    status: 'pending',
    search: 'meera',
    from: '2022-03-01',
    to: '2022-03-31'
  });

  assert.deepEqual(result.map(function (order) { return order.id; }), [1009]);
});

test('same-day orders 1009 through 1011 sort by newest order ID first', function () {
  var db = { orders: [
    { id: 1009, date: '28/11/2026' },
    { id: 1010, date: '28/11/2026' },
    { id: 1011, date: '28/11/2026' }
  ] };

  assert.deepEqual(orders.list(db).map(function (order) { return order.id; }), [1011, 1010, 1009]);
});
