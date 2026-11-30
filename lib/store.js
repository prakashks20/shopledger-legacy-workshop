var fs = require('fs');
var path = require('path');
var crypto = require('crypto');

var DB_FILE = path.join(__dirname, '..', 'data', 'db.json');
var LOCK_FILE = DB_FILE + '.lock';
var WAIT_SIGNAL = new Int32Array(new SharedArrayBuffer(4));

function ensureStructure(db) {
  if (!db.products) db.products = [];
  if (!db.orders) db.orders = [];
  if (!db.customers) db.customers = [];
  if (!db.settlements) db.settlements = [];
  if (!db.auditLog) db.auditLog = [];
  if (!db.idempotencyRecords) db.idempotencyRecords = [];
  if (!db.nextOrderId) db.nextOrderId = 1001;
  if (!db.nextSettlementId) db.nextSettlementId = 501;
  return db;
}

exports.read = function () {
  var raw = fs.readFileSync(DB_FILE, 'utf8');
  var parsed = JSON.parse(raw);
  return ensureStructure(parsed);
};

exports.write = function (db) {
  ensureStructure(db);
  var tempFile = DB_FILE + '.' + process.pid + '.' + crypto.randomBytes(8).toString('hex') + '.tmp.json';
  var mode = 0o600;
  try { mode = fs.statSync(DB_FILE).mode & 0o777; } catch (e) {}
  var contents = JSON.stringify(db, null, 2);
  var tempFd = null;
  try {
    tempFd = fs.openSync(tempFile, 'wx', mode);
    fs.writeFileSync(tempFd, contents);
    fs.fsyncSync(tempFd);
    fs.closeSync(tempFd);
    tempFd = null;
    fs.renameSync(tempFile, DB_FILE);
    try {
      var directoryFd = fs.openSync(path.dirname(DB_FILE), 'r');
      try { fs.fsyncSync(directoryFd); } finally { fs.closeSync(directoryFd); }
    } catch (e) {
      // Directory fsync is unavailable on some platforms; the atomic rename still protects file integrity.
    }
  } catch (e) {
    if (tempFd !== null) {
      try { fs.closeSync(tempFd); } catch (closeError) {}
    }
    try { fs.unlinkSync(tempFile); } catch (cleanupError) {}
    throw e;
  }
};

function processIsAlive(pid) {
  if (!pid || !isFinite(pid)) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
}

function acquireLock() {
  var deadline = Date.now() + 15000;
  var token = crypto.randomBytes(12).toString('hex');
  while (Date.now() < deadline) {
    var fd = null;
    try {
      fd = fs.openSync(LOCK_FILE, 'wx', 0o600);
      fs.writeFileSync(fd, JSON.stringify({ pid: process.pid, token: token, createdAt: Date.now() }));
      return { fd: fd, token: token };
    } catch (e) {
      if (e.code !== 'EEXIST') {
        if (fd !== null) {
          try { fs.closeSync(fd); } catch (closeError) {}
          try { fs.unlinkSync(LOCK_FILE); } catch (unlinkError) {}
        }
        throw e;
      }
      try {
        var stat = fs.statSync(LOCK_FILE);
        if (Date.now() - stat.mtimeMs > 30000) {
          var lock = null;
          try { lock = JSON.parse(fs.readFileSync(LOCK_FILE, 'utf8')); } catch (parseError) {}
          if (!lock || !processIsAlive(Number(lock.pid))) fs.unlinkSync(LOCK_FILE);
        }
      } catch (lockError) {
        if (lockError.code === 'ENOENT') continue;
      }
      Atomics.wait(WAIT_SIGNAL, 0, 0, 10);
    }
  }
  var lockError = new Error('Timed out waiting for the database write lock');
  lockError.code = 'DB_LOCK_TIMEOUT';
  throw lockError;
}

function releaseLock(lockHandle) {
  try { fs.closeSync(lockHandle.fd); } catch (e) {}
  try {
    var lock = JSON.parse(fs.readFileSync(LOCK_FILE, 'utf8'));
    if (lock.token === lockHandle.token) fs.unlinkSync(LOCK_FILE);
  } catch (e) {}
}

// Run read/modify/write operations under a cross-process lock. Mutators return
// { commit: boolean, value: any }; rejected requests can skip the disk write.
exports.transaction = function (mutator) {
  var lockHandle = acquireLock();
  try {
    var db = exports.read();
    var result = mutator(db);
    if (!result || result.commit !== false) exports.write(db);
    return result && Object.prototype.hasOwnProperty.call(result, 'value') ? result.value : result;
  } finally {
    releaseLock(lockHandle);
  }
};

exports.appendAudit = function (db, action, details) {
  if (!db.auditLog) db.auditLog = [];
  db.auditLog.unshift({
    ts: new Date().toISOString(),
    action: action,
    details: details || ''
  });
  if (db.auditLog.length > 100) {
    db.auditLog = db.auditLog.slice(0, 100);
  }
};
