function weightedChoice(entries) {
  const total = entries.reduce((sum, item) => sum + Number(item.weight || 0), 0);
  if (total <= 0) return null;
  let roll = Math.random() * total;
  for (const item of entries) { roll -= Number(item.weight || 0); 
    if (roll <= 0) return item; }
  return entries[entries.length - 1] || null;
}

module.exports = { weightedChoice };
