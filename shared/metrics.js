(function (root, factory) {
  var metrics = factory();
  if (typeof module === 'object' && module.exports) module.exports = metrics;
  else root.Metrics = metrics;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function valid(value) {
    return (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) && Number.isFinite(Number(value));
  }
  function number(value, fallback) { return valid(value) ? Number(value) : (fallback === undefined ? 0 : fallback); }
  function ratio(a, b, scale) {
    var denominator = number(b);
    if (denominator <= 0 || !valid(a)) return 0;
    var result = number(a) / denominator * (scale === undefined ? 100 : scale);
    return Number.isFinite(result) ? result : 0;
  }
  function percent(a, b) { return Math.round(ratio(a, b)); }
  function average(values) {
    var numbers = values.filter(valid).map(Number);
    if (!numbers.length) return null;
    // Divide before summing to avoid overflow in intermediate totals.
    var result = numbers.reduce(function (sum, value) { return sum + value / numbers.length; }, 0);
    return Number.isFinite(result) ? result : null;
  }
  return { valid: valid, number: number, ratio: ratio, percent: percent, average: average };
});
