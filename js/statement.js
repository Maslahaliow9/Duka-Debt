// Customer statements, and one payment spread across several debts.
function statementText(c) {
  const lines = c.debts.filter(d => debtRemaining(d) > 0).reverse().map(d =>
    `${new Date(d.created_at).toLocaleDateString('en-KE', { day: 'numeric', month: 'short' })}  ${d.description || 'Debt'}: ${money(debtRemaining(d))}`);
  return `${getShopName() || 'Duka Debt'}\nStatement for ${c.name}\n\n${lines.join('\n')}\n\nTotal to pay: ${money(totalOwed(c))}`;
}

async function shareStatement(c) {
  const text = statementText(c);
  try {
    if (navigator.share) { await navigator.share({ text }); return; }
    await navigator.clipboard.writeText(text);
    toast('Statement copied. Paste it into a message.');
  } catch (e) {
    if (e.name !== 'AbortError') toast('Could not share the statement.', 'error');
  }
}

// Money paid goes to the oldest debt first.
async function recordCustomerPayment(c) {
  const owed = totalOwed(c);
  const v = await askForm('Record payment', [
    { name: 'amount', label: `Amount paid (KSh). ${money(owed)} is owed.`, type: 'number', value: owed },
  ], 'Record payment', 'The oldest debt is cleared first.');
  if (!v) return;
  let left = Math.round(parseFloat(v.amount) * 100) / 100;
  if (!left || left <= 0) { toast('Enter an amount above 0.', 'error'); return; }
  if (left > owed) { toast(`That is more than the ${money(owed)} owed.`, 'error'); return; }

  const oldestFirst = c.debts.filter(d => debtRemaining(d) > 0)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  for (const d of oldestFirst) {
    if (left <= 0) break;
    const part = Math.min(left, debtRemaining(d));
    const paid = Number(d.paid_amount || 0) + part;
    const full = paid >= Number(d.amount);
    const { error } = await sb.from('debts')
      .update({ paid_amount: paid, paid: full, paid_at: full ? new Date().toISOString() : null })
      .eq('id', d.id);
    if (error) { toast('Only part of the payment was saved. Check the balance before trying again.', 'error'); break; }
    left = Math.round((left - part) * 100) / 100;
    if (left <= 0) toast('Payment saved');
  }
  await refresh();
}

function printStatement(c) {
  let area = document.getElementById('print-area');
  if (!area) { area = document.createElement('div'); area.id = 'print-area'; document.body.appendChild(area); }
  area.innerHTML = `<pre style="font:13px/1.6 sans-serif;white-space:pre-wrap">${escapeHtml(statementText(c))}</pre>`;
  window.print();
}
