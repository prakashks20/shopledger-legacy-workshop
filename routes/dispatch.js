var express = require('express');
var store = require('../lib/store');
var orders = require('../lib/orders');

var router = express.Router();

router.post('/orders/:id/dispatch', function (req, res) {
  var outcome;
  try {
    outcome = store.transaction(function (db) {
      var result = orders.dispatch(db, req.params.id);
      if (!result.ok) return { commit: false, value: { error: result.error } };
      store.appendAudit(db, 'ORDER_DISPATCHED', 'Order #' + result.order.id + ' dispatched');
      return { commit: true, value: result.order };
    });
  } catch (err) {
    if (err.code === 'DB_LOCK_TIMEOUT') return res.status(503).json({ error: 'Database is busy; please retry this request' });
    return res.status(500).json({ error: 'Unable to dispatch order' });
  }
  if (outcome.error) return res.status(400).json(outcome);
  res.json(outcome);
});

module.exports = router;
