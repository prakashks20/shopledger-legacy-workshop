var express = require('express');
var store = require('../lib/store');
var ledger = require('../lib/ledger');
var idempotency = require('../lib/idempotency');

var router = express.Router();

router.get('/customers', function (req, res) {
  var db = store.read();
  res.json({
    customers: ledger.listCustomers(db),
    settlements: (db.settlements || []).slice(0, 25)
  });
});

router.post('/customers/:id/settle', function (req, res) {
  var body = req.body || {};
  var key = idempotency.getKey(req, body);
  if (!key) return res.status(400).json({ error: 'Idempotency-Key is required for settlement requests' });
  var outcome;
  try {
    outcome = store.transaction(function (db) {
      var replay = idempotency.find(db, 'settlement:' + req.params.id, key, body);
      if (replay.conflict) return { commit: false, value: { status: 409, body: { error: 'Idempotency key was already used with a different request' } } };
      if (replay.found) return { commit: false, value: { status: 201, body: replay.response } };

      var result = ledger.recordSettlement(
        db,
        req.params.id,
        body.amount,
        body.mode || 'upi',
        body.note || ''
      );
      if (!result.ok) return { commit: false, value: { status: 400, body: { error: result.error } } };

      store.appendAudit(
        db,
        'KHATA_SETTLEMENT',
        result.customer.name + ' settled ₹' + result.settlement.amount.toFixed(2) + ' via ' + (body.mode || 'upi').toUpperCase()
      );
      idempotency.save(db, 'settlement:' + req.params.id, key, idempotency.fingerprint(body), result);
      return { commit: true, value: { status: 201, body: result } };
    });
  } catch (err) {
    if (err.code === 'DB_LOCK_TIMEOUT') return res.status(503).json({ error: 'Database is busy; please retry this request' });
    return res.status(500).json({ error: 'Unable to record settlement' });
  }
  res.status(outcome.status).json(outcome.body);
});

module.exports = router;
