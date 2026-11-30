var express = require('express');
var store = require('../lib/store');
var inventory = require('../lib/inventory');
var pricing = require('../lib/pricing');
var coupons = require('../lib/coupons');
var orders = require('../lib/orders');
var ledger = require('../lib/ledger');
var cart = require('../lib/cart');
var idempotency = require('../lib/idempotency');

var router = express.Router();

router.get('/orders', function (req, res) {
  var db = store.read();
  var filters = {
    status: req.query.status || 'all',
    search: req.query.search || '',
    from: req.query.from || '',
    to: req.query.to || ''
  };
  res.json(orders.list(db, filters));
});

router.get('/orders/:id', function (req, res) {
  var db = store.read();
  var o = orders.get(db, req.params.id);
  if (!o) return res.status(404).json({ error: 'Order not found' });
  res.json(o);
});

router.post('/orders', function (req, res) {
  var body = req.body || {};
  var key = idempotency.getKey(req, body);
  if (!key) return res.status(400).json({ error: 'Idempotency-Key is required for order checkout' });
  var result;
  try {
    result = store.transaction(function (db) {
      var replay = idempotency.find(db, 'order', key, body);
      if (replay.conflict) return { commit: false, value: { status: 409, body: { error: 'Idempotency key was already used with a different request' } } };
      if (replay.found) return { commit: false, value: { status: 201, body: replay.response } };

      var resolved = cart.resolveItems(db, body.items);
      if (!resolved.ok) return { commit: false, value: { status: 400, body: { error: resolved.error } } };
      var items = resolved.items;
      var requestedStatus = body.status || 'completed';
      if (requestedStatus !== 'completed' && requestedStatus !== 'pending') {
        return { commit: false, value: { status: 400, body: { error: 'Initial status must be completed or pending' } } };
      }

      var stock = inventory.check(db.products, items);
      if (!stock.ok) return { commit: false, value: { status: 409, body: { error: stock.msg } } };

      var sub = pricing.subtotal(items);
      var rawCoupon = coupons.normalizeCode(body.coupon);
      if (rawCoupon) {
        var checkCoupon = coupons.validate(rawCoupon, sub);
        if (!checkCoupon.valid) return { commit: false, value: { status: 400, body: { error: checkCoupon.error } } };
      }

      var totals = pricing.computeTotals(items, rawCoupon);
      var paymentMode = (body.paymentMode || 'cash').toLowerCase();
      var customerName = (body.customer || '').trim() || 'Walk-in';
      var customerId = body.customerId ? Number(body.customerId) : null;

      if (customerId) {
        var custObj = ledger.findCustomer(db, customerId);
        if (custObj) customerName = custObj.name;
      }

      if (paymentMode === 'khata') {
        if (!customerId) {
          return { commit: false, value: { status: 400, body: { error: 'Select a registered Khata customer account for credit billing' } } };
        }
        var khataRes = ledger.chargeOrderToKhata(db, customerId, totals.total);
        if (!khataRes.ok) return { commit: false, value: { status: 409, body: { error: khataRes.error } } };
      }

      inventory.reserve(db.products, items);
      var order = orders.add(db, {
        customer: customerName,
        customerId: customerId,
        paymentMode: paymentMode,
        status: requestedStatus,
        items: items,
        coupon: rawCoupon,
        subtotal: totals.subtotal,
        discount: totals.discount,
        tax: totals.tax,
        total: totals.total
      });
      store.appendAudit(db, 'ORDER_CREATED', 'Order #' + order.id + ' (' + customerName + ') ₹' + order.total.toFixed(2));
      idempotency.save(db, 'order', key, idempotency.fingerprint(body), order);
      return { commit: true, value: { status: 201, body: order } };
    });
  } catch (err) {
    if (err.code === 'DB_LOCK_TIMEOUT') return res.status(503).json({ error: 'Database is busy; please retry this request' });
    return res.status(500).json({ error: 'Unable to save order' });
  }
  res.status(result.status).json(result.body);
});

router.post('/orders/:id/cancel', function (req, res) {
  var reason = (req.body && req.body.reason) ? req.body.reason : 'Cancelled from order desk';
  var outcome;
  try {
    outcome = store.transaction(function (db) {
      var result = orders.cancel(db, req.params.id, reason);
      if (!result.ok) return { commit: false, value: { error: result.error } };
      store.appendAudit(db, 'ORDER_CANCELLED', 'Order #' + result.order.id + ' cancelled');
      return { commit: true, value: result.order };
    });
  } catch (err) {
    if (err.code === 'DB_LOCK_TIMEOUT') return res.status(503).json({ error: 'Database is busy; please retry this request' });
    return res.status(500).json({ error: 'Unable to cancel order' });
  }
  if (outcome.error) return res.status(400).json(outcome);
  res.json(outcome);
});

module.exports = router;
