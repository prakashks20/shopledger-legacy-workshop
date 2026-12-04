var tax = require('./tax');
var coupons = require('./coupons');

function round2(n) {
  return Math.round((Number(n) + 1e-9) * 100) / 100;
}

exports.round2 = round2;

exports.subtotal = function (items) {
  var s = 0;
  for (var i = 0; i < items.length; i++) {
    s += round2(Number(items[i].price) * Number(items[i].qty));
  }
  return round2(s);
};

exports.discount = function (subtotal, code) {
  return coupons.calculateDiscount(subtotal, code);
};

// Updated Jul 2021 (Vikram):
// 1. Apportion cart-level coupon discount across line items proportionally
// 2. Apply item-specific HSN GST slab (5%, 12%, 18%) on post-discount taxable value
exports.computeTotals = function (items, code) {
  var grossCents = [];
  var grossTotalCents = 0;
  for (var g = 0; g < items.length; g++) {
    grossCents.push(Math.round(Number(items[g].price) * Number(items[g].qty) * 100));
    grossTotalCents += grossCents[g];
  }
  var sub = round2(grossTotalCents / 100);
  var disc = exports.discount(sub, code);
  var discountCents = Math.round(disc * 100);
  var apportioned = [];
  var apportionedTotal = 0;
  var remainders = [];
  for (var a = 0; a < grossCents.length; a++) {
    var exactShare = grossTotalCents > 0 ? discountCents * grossCents[a] / grossTotalCents : 0;
    var baseShare = Math.floor(exactShare);
    apportioned.push(baseShare);
    apportionedTotal += baseShare;
    remainders.push({ index: a, remainder: exactShare - baseShare });
  }
  remainders.sort(function (left, right) {
    return right.remainder - left.remainder || left.index - right.index;
  });
  for (var extra = 0; extra < discountCents - apportionedTotal; extra++) {
    if (remainders.length) apportioned[remainders[extra % remainders.length].index]++;
  }

  var totalTax = 0;
  var lineBreakdowns = [];

  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    var lineGross = round2(grossCents[i] / 100);
    var lineDiscount = round2(apportioned[i] / 100);
    var lineTaxable = round2(lineGross - lineDiscount);
    var rate = tax.getRateForItem(it);
    var lineTax = round2(lineTaxable * rate);

    totalTax = round2(totalTax + lineTax);
    lineBreakdowns.push({
      id: it.id,
      name: it.name,
      hsn: it.hsn || '',
      gstPercent: Math.round(rate * 100),
      gross: lineGross,
      discount: lineDiscount,
      taxable: lineTaxable,
      tax: lineTax,
      net: round2(lineTaxable + lineTax)
    });
  }

  var taxable = round2(sub - disc);
  var split = tax.splitCgstSgst(totalTax);

  return {
    subtotal: round2(sub),
    discount: round2(disc),
    taxable: taxable,
    tax: round2(totalTax),
    cgst: split.cgst,
    sgst: split.sgst,
    total: round2(taxable + totalTax),
    lines: lineBreakdowns
  };
};
