'use strict';

var inventory = require('./inventory');
var tax = require('./tax');

exports.resolveItems = function (db, rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { ok: false, error: 'Pick at least one item to place an order' };
  }

  var items = [];
  for (var i = 0; i < rawItems.length; i++) {
    var raw = rawItems[i] || {};
    var product = inventory.find(db.products || [], raw.id);
    if (!product) return { ok: false, error: 'Unknown product ID ' + raw.id };

    var qtyValue = raw.qty;
    var supportedQtyType = typeof qtyValue === 'number' ||
      (typeof qtyValue === 'string' && qtyValue.trim() !== '');
    var qty = supportedQtyType ? Number(qtyValue) : NaN;
    if (!Number.isSafeInteger(qty) || qty < 1) {
      return { ok: false, error: 'Quantity for ' + product.name + ' must be a positive whole number' };
    }

    items.push({
      id: product.id,
      sku: product.sku,
      name: product.name,
      hsn: product.hsn,
      gstRate: tax.getRateForItem(product),
      price: product.price,
      qty: qty
    });
  }

  return { ok: true, items: items };
};
