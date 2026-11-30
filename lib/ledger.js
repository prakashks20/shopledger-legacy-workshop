var dates = require('./dates');

function round2(n) {
  return Math.round((Number(n) + 1e-9) * 100) / 100;
}

function findCustomer(db, id) {
  if (!id || !db.customers) return null;
  for (var i = 0; i < db.customers.length; i++) {
    if (db.customers[i].id == id) return db.customers[i];
  }
  return null;
}

// Older settlement requests could concatenate string amounts into totalSettled.
// Settlement history is the source of truth for those string-valued totals.
function totalSettledFor(db, customer) {
  if (typeof customer.totalSettled !== 'string' || !db.settlements) {
    return Number(customer.totalSettled || 0);
  }

  var total = 0;
  var found = false;
  for (var i = 0; i < db.settlements.length; i++) {
    var entry = db.settlements[i];
    if (entry.customerId == customer.id) {
      total += Number(entry.amount || 0);
      found = true;
    }
  }
  return found ? round2(total) : Number(customer.totalSettled || 0);
}

exports.findCustomer = findCustomer;

exports.listCustomers = function (db) {
  return (db.customers || []).map(function (c) {
    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      type: c.type || 'Retail',
      gstin: c.gstin || '',
      creditLimit: c.creditLimit == null ? 5000 : Number(c.creditLimit),
      openingBalance: c.openingBalance || 0,
      totalBilled: c.totalBilled || 0,
      totalSettled: totalSettledFor(db, c),
      balance: round2(Number(c.openingBalance || 0) + Number(c.totalBilled || 0) - totalSettledFor(db, c))
    };
  });
};

// Called when an order is placed with paymentMode === 'khata'
exports.chargeOrderToKhata = function (db, customerId, orderTotal) {
  var c = findCustomer(db, customerId);
  if (!c) return { ok: false, error: 'Customer account not found for Khata billing' };

  var settled = totalSettledFor(db, c);
  var currentBalance = round2(Number(c.openingBalance || 0) + Number(c.totalBilled || 0) - settled);
  var projected = round2(currentBalance + Number(orderTotal));

  var creditLimit = c.creditLimit == null ? 5000 : Number(c.creditLimit);
  if (projected > creditLimit) {
    return {
      ok: false,
      error: 'Khata credit limit exceeded for ' + c.name + ' (Limit: ₹' + creditLimit + ', Projected: ₹' + projected.toFixed(2) + ')'
    };
  }

  c.totalBilled = round2((c.totalBilled || 0) + Number(orderTotal));
  c.balance = round2(Number(c.openingBalance || 0) + c.totalBilled - settled);
  return { ok: true, customer: c };
};

exports.reverseOrderDebit = function (db, customerId, orderTotal) {
  var c = findCustomer(db, customerId);
  if (!c) return;
  c.totalBilled = Math.max(0, round2((c.totalBilled || 0) - Number(orderTotal)));
  c.balance = round2(Number(c.openingBalance || 0) + c.totalBilled - totalSettledFor(db, c));
};

// Records a customer payment settling their outstanding Khata balance
exports.recordSettlement = function (db, customerId, amount, mode, note) {
  var c = findCustomer(db, customerId);
  if (!c) return { ok: false, error: 'Customer not found' };

  var supportedAmountType = typeof amount === 'number' || typeof amount === 'string';
  var parsedAmount = supportedAmountType && !(typeof amount === 'string' && amount.trim() === '')
    ? Number(amount)
    : NaN;
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    return { ok: false, error: 'Settlement amount must be greater than zero' };
  }
  var settlementAmount = round2(parsedAmount);
  if (settlementAmount <= 0) {
    return { ok: false, error: 'Settlement amount must be greater than zero' };
  }

  // Update customer ledger totals
  c.totalSettled = round2(totalSettledFor(db, c) + settlementAmount);
  c.balance = round2(Number(c.openingBalance || 0) + Number(c.totalBilled || 0) - c.totalSettled);

  var entry = {
    id: db.nextSettlementId++,
    customerId: c.id,
    customerName: c.name,
    date: dates.today(),
    amount: settlementAmount,
    mode: mode || 'upi',
    note: note || 'Khata settlement'
  };

  if (!db.settlements) db.settlements = [];
  db.settlements.unshift(entry);

  return {
    ok: true,
    settlement: entry,
    customer: c
  };
};
