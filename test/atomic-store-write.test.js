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

test('database replacement writes a complete temporary file before replacing the live JSON file', function () {
  var db = fixture();
  var originalWriteFileSync = fs.writeFileSync;
  var originalRenameSync = fs.renameSync;
  var originalOpenSync = fs.openSync;
  var originalFsyncSync = fs.fsyncSync;
  var originalCloseSync = fs.closeSync;
  var writes = [];
  var renames = [];
  var opened = [];
  var dbPath = path.join(__dirname, '..', 'data', 'db.json');

  fs.openSync = function (target, flags) {
    opened.push({ target: target, flags: flags });
    return opened.length;
  };
  fs.writeFileSync = function (target, content) { writes.push({ target: target, content: content }); };
  fs.fsyncSync = function () {};
  fs.closeSync = function () {};
  fs.renameSync = function (source, target) { renames.push({ source: source, target: target }); };
  try {
    store.write(db);
  } finally {
    fs.writeFileSync = originalWriteFileSync;
    fs.renameSync = originalRenameSync;
    fs.openSync = originalOpenSync;
    fs.fsyncSync = originalFsyncSync;
    fs.closeSync = originalCloseSync;
  }

  assert.equal(writes.length, 1);
  assert.equal(typeof writes[0].target, 'number');
  assert.notEqual(opened[0].target, dbPath);
  assert.match(opened[0].target, /\.tmp\.json$/);
  assert.equal(renames.length, 1);
  assert.equal(renames[0].source, opened[0].target);
  assert.equal(renames[0].target, dbPath);
  assert.doesNotThrow(function () { JSON.parse(writes[0].content); });
});
