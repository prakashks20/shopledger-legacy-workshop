'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var http = require('node:http');
var fs = require('node:fs');
var path = require('node:path');
var app = require('../server');
var store = require('../lib/store');
var pricing = require('../lib/pricing');
var ledger = require('../lib/ledger');
var invoice = require('../lib/invoice');

function fixture() {
  return {
    nextOrderId: 1,
    nextSettlementId: 1,
    products: [{ id: 1, sku: 'RICE-1', name: 'Rice', hsn: '1006', gstRate: 0.12, price: 50.05, stock: 10, reserved: 0 }],
    customers: [{ id: 1, name: 'Khata Customer', creditLimit: 0, openingBalance: 0, totalBilled: 0, totalSettled: 0 }],
    orders: [],
    settlements: [],
    auditLog: []
  };
}

function withAppDb(db, run) {
  var originalRead = store.read;
  var originalWrite = store.write;
  var originalAppendAudit = store.appendAudit;
  var originalTransaction = store.transaction;
  var server;

  store.read = function () { return db; };
  store.write = function () {};
  store.appendAudit = function (target, action, details) {
    target.auditLog.unshift({ action: action, details: details || '' });
  };
  store.transaction = function (mutator) {
    var result = mutator(db);
    return result && Object.prototype.hasOwnProperty.call(result, 'value') ? result.value : result;
  };

  return new Promise(function (resolve, reject) {
    server = app.listen(0, '127.0.0.1', function () {
      var address = server.address();
      function request(method, route, body) {
        return new Promise(function (resolveRequest, rejectRequest) {
          var payload = body == null ? null : Buffer.from(JSON.stringify(body));
          var req = http.request({
            host: '127.0.0.1',
            port: address.port,
            path: '/api' + route,
            method: method,
            headers: payload ? {
              'Content-Type': 'application/json',
              'Content-Length': payload.length
            } : {}
          }, function (res) {
            var chunks = [];
            res.on('data', function (chunk) { chunks.push(chunk); });
            res.on('end', function () {
              var text = Buffer.concat(chunks).toString();
              var parsed;
              try { parsed = text ? JSON.parse(text) : null; } catch (err) { parsed = text; }
              resolveRequest({ status: res.statusCode, body: parsed });
            });
          });
          req.on('error', rejectRequest);
          if (payload) req.write(payload);
          req.end();
        });
      }

      Promise.resolve().then(function () { return run(request); }).then(function (value) {
        server.close(function () {
          store.read = originalRead;
          store.write = originalWrite;
          store.appendAudit = originalAppendAudit;
          store.transaction = originalTransaction;
          resolve(value);
        });
      }, function (err) {
        server.close(function () {
          store.read = originalRead;
          store.write = originalWrite;
          store.appendAudit = originalAppendAudit;
          store.transaction = originalTransaction;
          reject(err);
        });
      });
    });
    server.on('error', function (err) {
      store.read = originalRead;
      store.write = originalWrite;
      store.appendAudit = originalAppendAudit;
      store.transaction = originalTransaction;
      reject(err);
    });
  });
}

module.exports = { fixture: fixture, withAppDb: withAppDb, store: store, pricing: pricing, ledger: ledger, invoice: invoice, fs: fs, path: path };
