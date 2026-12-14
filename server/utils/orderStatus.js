const transitions = Object.freeze({
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: []
});
function canTransitionOrderStatus(current, next) {
  return current === next || Boolean(transitions[current] && transitions[current].includes(next));
}
module.exports = { canTransitionOrderStatus, transitions };
