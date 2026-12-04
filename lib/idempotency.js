'use strict';

var crypto = require('crypto');

function fingerprint(payload) {
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

exports.getKey = function (req, body) {
  return String((req.get && req.get('Idempotency-Key')) || (body && body.idempotencyKey) || '').trim();
};

exports.fingerprint = fingerprint;

exports.find = function (db, scope, key, payload) {
  if (!key) return { found: false };
  var records = db.idempotencyRecords || [];
  var hash = fingerprint(payload);
  for (var i = 0; i < records.length; i++) {
    var record = records[i];
    if (record.scope === scope && record.key === key) {
      if (record.fingerprint !== hash) return { found: true, conflict: true };
      return { found: true, response: record.response };
    }
  }
  return { found: false, fingerprint: hash };
};

exports.save = function (db, scope, key, fingerprintValue, response) {
  if (!key) return;
  if (!db.idempotencyRecords) db.idempotencyRecords = [];
  db.idempotencyRecords.push({
    scope: scope,
    key: key,
    fingerprint: fingerprintValue,
    response: JSON.parse(JSON.stringify(response))
  });
};
