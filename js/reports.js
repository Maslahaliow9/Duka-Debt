// Reports tab: worked out on the phone from the records already loaded.
function reportFigures() {
  const debts = allDebts();
  const unpaid = debts.filter(d => debtRemaining(d) > 0);
  const total = grandTotal();
  const given = debts.reduce((s, d) => s + Number(d.amount), 0);
  const back = given - total;
  const rate = given ? Math.floor(back / given * 100) : 0;

  const ages = [['0 to 13 days', 0, 14], ['14 to 29 days', 14, 30], ['30 days or more', 30, Infinity]].map(([label, from, to]) => ({
    label,
    value: unpaid.filter(d => { const n = Math.floor((Date.now() - new Date(d.created_at)) / 864e5); return n >= from && n < to; })
      .reduce((s, d) => s + debtRemaining(d), 0),
  }));

  const now = new Date();
  const months = [5, 4, 3, 2, 1, 0].map(back => {
    const m = new Date(now.getFullYear(), now.getMonth() - back, 1);
    return {
      label: m.toLocaleDateString('en-KE', { month: 'short', year: 'numeric' }),
      value: debts.filter(d => { const t = new Date(d.created_at); return t.getFullYear() === m.getFullYear() && t.getMonth() === m.getMonth(); })
        .reduce((s, d) => s + Number(d.amount), 0),
    };
  });

  const top = state.customers.filter(c => totalOwed(c) > 0).sort((a, b) => totalOwed(b) - totalOwed(a)).slice(0, 5)
    .map(c => ({ label: c.name, value: totalOwed(c) }));

  return { total, given, back, rate, ages, months, top };
}

function summaryReport() {
  const f = reportFigures();
  const bars = rows => rows.map(r => ({ label: r.label, value: r.value, text: money(r.value) }));
  downloadReport({
    title: 'Business summary', subtitle: `${pdfShop()} · ${pdfDate(Date.now())}`, filename: 'duka-debt-summary',
    stats: [{ label: 'Still owed', value: money(f.total) }, { label: 'Credit given', value: money(f.given) }, { label: 'Paid back', value: money(f.back) }, { label: 'Share paid back', value: f.rate + '%' }],
    sections: [{ heading: 'How old the unpaid money is', bars: bars(f.ages) }, { heading: 'Credit given by month', bars: bars(f.months) },
      { heading: 'Who owes the most', bars: bars(f.top), empty: 'Nobody owes you right now.' }],
  });
}

function renderReportsBody() {
  const { total, given, back, rate, ages, months, top } = reportFigures();
  const bars = (rows) => {
    const max = Math.max(1, ...rows.map(r => r.value));
    return rows.map(r => `
      <div class="bar-row">
        <div class="bar-head"><span>${escapeHtml(r.label)}</span><strong>${money(r.value)}</strong></div>
        <div class="bar-track"><span style="width:${r.value / max * 100}%"></span></div>
      </div>`).join('');
  };

  return `
    <div class="stat-grid">
      <div class="stat"><span>Still owed</span><strong>${money(total)}</strong></div>
      <div class="stat"><span>Credit given, all time</span><strong>${money(given)}</strong></div>
      <div class="stat"><span>Paid back</span><strong>${money(back)}</strong></div>
      <div class="stat"><span>Share paid back</span><strong>${rate}%</strong></div>
    </div>
    <div class="report-grid">
      <section class="panel"><h2>How old the unpaid money is</h2>${bars(ages)}</section>
      <section class="panel"><h2>Credit given by month</h2>${bars(months)}</section>
      <section class="panel"><h2>Who owes the most</h2>${top.length ? bars(top) : '<p class="hint-text">Nobody owes you right now.</p>'}</section>
      <section class="panel"><h2>Keep a copy of your records</h2>
        <p class="hint-text">Colourful PDF files you can save, print or send.</p>
        <button class="primary" id="summary-pdf">${icon('down')} Business summary (PDF)</button>
        <button class="ghost" id="full-backup">${icon('down')} All records (PDF)</button></section>
    </div>`;
}

function wireReports() {
  document.getElementById('full-backup').onclick = allRecordsReport;
  document.getElementById('summary-pdf').onclick = summaryReport;
}
