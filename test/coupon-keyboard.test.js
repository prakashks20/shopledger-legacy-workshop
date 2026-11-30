'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var support = require('../test-support/ui');
var makeUi = support.makeUi;
var loadOneProduct = support.loadOneProduct;
var fs = require('node:fs');
var path = require('node:path');

test('coupon shortcuts are native keyboard-operable controls', function () {
  var html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  var chipTags = html.match(/<[^>]+class="promo-chip"[^>]*>/g) || [];

  assert.ok(chipTags.length > 0, 'coupon shortcut controls should be present');
  chipTags.forEach(function (tag) {
    assert.match(tag, /^<button\b/i, 'coupon shortcuts should use native buttons');
  });
});
