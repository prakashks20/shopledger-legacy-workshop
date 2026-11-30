'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var fs = require('node:fs');
var path = require('node:path');
var vm = require('node:vm');

function makeUi() {
  var elements = {};
  var requests = [];

  function element(id) {
    if (!elements[id]) {
      var innerHTML = '';
      var textContent = '';
      var created = {
        id: id,
        value: '',
        className: '',
        style: {},
        disabled: false,
        hidden: false,
        focus: function () {},
        setAttribute: function (name, value) { this.attributes[name] = value; },
        getAttribute: function (name) { return this.attributes && this.attributes[name]; },
        attributes: {}
      };
      Object.defineProperty(created, 'innerHTML', {
        get: function () { return innerHTML; },
        set: function (value) {
          innerHTML = String(value);
          textContent = innerHTML.replace(/<[^>]*>/g, '');
        }
      });
      Object.defineProperty(created, 'textContent', {
        get: function () { return textContent; },
        set: function (value) { textContent = String(value); innerHTML = textContent; }
      });
      elements[id] = created;
    }
    return elements[id];
  }

  function FakeXMLHttpRequest() {}
  FakeXMLHttpRequest.prototype.open = function (method, url) {
    this.method = method;
    this.url = url;
  };
  FakeXMLHttpRequest.prototype.setRequestHeader = function () {};
  FakeXMLHttpRequest.prototype.send = function (body) {
    this.body = body;
    requests.push(this);
  };
  FakeXMLHttpRequest.prototype.respond = function (status, body) {
    this.status = status;
    this.responseText = JSON.stringify(body);
    this.onload();
  };

  var document = {
    getElementById: element,
    querySelector: function (selector) { return element('selector:' + selector); },
    querySelectorAll: function () { return []; }
  };
  var window = {};
  var context = { document: document, window: window, XMLHttpRequest: FakeXMLHttpRequest, console: console };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'app.js'), 'utf8'), context);

  function latestRequest(method, url) {
    for (var i = requests.length - 1; i >= 0; i--) {
      if ((!method || requests[i].method === method) && (!url || requests[i].url === url)) return requests[i];
    }
    return null;
  }

  return { document: document, window: window, requests: requests, latestRequest: latestRequest };
}

function loadOneProduct(ui) {
  ui.latestRequest('GET', '/api/products').respond(200, [{
    id: 1, sku: 'RICE-1', name: 'Rice', category: 'Staples', unit: 'kg', hsn: '1006', gstPercent: 5,
    price: 50.05, stock: 10, sellable: 10, reorderLevel: 2
  }]);
}

module.exports = { makeUi: makeUi, loadOneProduct: loadOneProduct };
