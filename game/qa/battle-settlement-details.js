// Decision 029. Display only the amounts recorded by this battle.
const missing = '未提供';
function amount(value) {
  if (typeof value === 'string' && /^(0|[1-9]\d*)$/.test(value)) return value;
  if (Number.isSafeInteger(value) && value >= 0) return String(value);
  return missing;
}

export function settlement(receipt) {
  const rewards = receipt.rewards ?? {};
  const parts = [rewards.kill, rewards.clear, rewards.first].map(amount);
  const total = parts.includes(missing) ? missing
    : parts.reduce((sum, part) => sum + BigInt(part), 0n).toString();
  const [kill, clear, first] = parts;
  return { kill, clear, first, total, equipment: amount(receipt.equipmentCount) };
}

export function settlementDetails(doc, values) {
  const details = doc.createElement('details');
  const summary = doc.createElement('summary');
  const list = doc.createElement('dl');
  function updateLabel() {
    summary.textContent = details.open ? '折疊戰鬥結算詳情' : '展開戰鬥結算詳情';
  }
  updateLabel();
  details.addEventListener('toggle', updateLabel);
  for (const [label, value] of [
    ['擊殺金幣', values.kill], ['通關金幣', values.clear],
    ['首次通關金幣', values.first], ['金幣合計', values.total],
    ['裝備件數', values.equipment]
  ]) {
    const term = doc.createElement('dt');
    const data = doc.createElement('dd');
    term.textContent = label;
    data.textContent = value;
    list.append(term, data);
  }
  details.append(summary, list);
  return details;
}
