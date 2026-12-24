// Colourful PDF reports, drawn on the phone itself. No outside tools, works offline.
const PDF_C = { dark: '#043D29', green: '#007A48', gold: '#FFC21F', red: '#D1495B', blue: '#1D6FB8', purple: '#6B3FA0', ink: '#0B2E20', soft: '#EFFAF3', line: '#CBE7D7', muted: '#557566' };

function loadPdfLogo() {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = 'icon-512.png?v=2';
  });
}

// Striped band in the style of a kikoi cloth.
function pdfStripes(x, y, w) {
  const bands = [[PDF_C.gold, 14], ['#fff', 4], [PDF_C.red, 9], ['#fff', 3], [PDF_C.blue, 7], [PDF_C.gold, 4], [PDF_C.green, 11]];
  bands.forEach(([colour, h]) => { ctxRef.fillStyle = colour; ctxRef.fillRect(x, y, w, h); y += h; });
}
let ctxRef = null;

function pdfText(text, x, y, { size = 22, weight = 400, colour = PDF_C.ink, align = 'left', max, fit } = {}) {
  const ctx = ctxRef;
  ctx.font = `${weight} ${size}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  let t = String(text);
  // Money and titles shrink to fit, so no figure is ever cut off.
  while (fit && size > 10 && ctx.measureText(t).width > max) ctx.font = `${weight} ${--size}px "Plus Jakarta Sans", system-ui, sans-serif`;
  if (max && ctx.measureText(t).width > max) {
    while (t.length > 1 && ctx.measureText(t + '…').width > max) t = t.slice(0, -1);
    t += '…';
  }
  ctx.fillText(t, x, y);
}

// Breaks long names and items onto more lines instead of cutting them.
function pdfLines(text, size, weight, max) {
  ctxRef.font = `${weight} ${size}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const lines = [''];
  for (const word of String(text).split(/\s+/)) {
    const i = lines.length - 1;
    const next = lines[i] ? `${lines[i]} ${word}` : word;
    if (ctxRef.measureText(next).width <= max) { lines[i] = next; continue; }
    let rest = word;
    if (lines[i]) lines.push('');
    while (ctxRef.measureText(rest).width > max && rest.length > 1) {
      let n = rest.length - 1;
      while (n > 1 && ctxRef.measureText(rest.slice(0, n)).width > max) n--;
      lines[lines.length - 1] = rest.slice(0, n); lines.push(''); rest = rest.slice(n);
    }
    lines[lines.length - 1] = rest;
  }
  return lines.slice(0, 6);
}

function pdfBox(x, y, w, h, r, fill) {
  const ctx = ctxRef;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fill();
}

// spec: { title, subtitle, filename, landscape, stats: [{label, value}], sections: [{heading, bars} | {heading, cols, rows, foot, empty}] }
async function buildReport(spec) {
  const logo = await loadPdfLogo();
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const W = spec.landscape ? 1754 : 1240;
  const H = spec.landscape ? 1240 : 1754;
  const M = 64;
  const inner = W - M * 2;
  const pages = [];
  let y = 0;

  const newPage = () => {
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    pages.push(canvas);
    const ctx = ctxRef = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    const first = pages.length === 1;
    const head = first ? 232 : 116;
    const grad = ctx.createLinearGradient(0, 0, W, head);
    grad.addColorStop(0, PDF_C.dark); grad.addColorStop(1, '#0B9A5B');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, head);
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    ctx.beginPath(); ctx.arc(W - 90, 20, first ? 210 : 110, 0, 7); ctx.fill();
    const s = first ? 124 : 72;
    if (logo) {
      ctx.save(); ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(M, (head - s) / 2, s, s, s * .24); else ctx.rect(M, (head - s) / 2, s, s);
      ctx.clip(); ctx.drawImage(logo, M, (head - s) / 2, s, s); ctx.restore();
    }
    const tx = M + s + 28;
    if (first) {
      pdfText('DUKA DEBT', tx, 82, { size: 26, weight: 800, colour: PDF_C.gold });
      pdfText(spec.title, tx, 136, { size: 46, weight: 800, colour: '#fff', max: W - tx - M, fit: true });
      pdfText(spec.subtitle, tx, 180, { size: 24, colour: '#DDF3E7', max: W - tx - M });
    } else {
      pdfText(spec.title, tx, head / 2 + 11, { size: 30, weight: 800, colour: '#fff', max: W - tx - M });
    }
    pdfStripes(0, head, W);
    y = head + 52 + 44;
  };

  const bottom = () => H - 120;
  const room = h => { if (y + h > bottom()) { newPage(); return false; } return true; };
  newPage();

  // Coloured summary tiles
  const tiles = spec.stats || [];
  if (tiles.length) {
    const colours = [PDF_C.red, PDF_C.blue, PDF_C.green, PDF_C.purple];
    const gap = 20, tw = (inner - gap * (tiles.length - 1)) / tiles.length;
    tiles.forEach((t, i) => {
      const x = M + i * (tw + gap);
      pdfBox(x, y, tw, 138, 22, colours[i % 4]);
      pdfText(t.label, x + 24, y + 48, { size: 21, colour: '#fff', max: tw - 40 });
      pdfText(t.value, x + 24, y + 104, { size: 34, weight: 800, colour: '#fff', max: tw - 40, fit: true });
    });
    y += 138 + 52;
  }

  for (const sec of spec.sections) {
    room(230);
    pdfBox(M, y - 2, 10, 34, 5, PDF_C.gold);
    pdfText(sec.heading, M + 26, y + 26, { size: 30, weight: 800, colour: PDF_C.dark });
    y += 58;

    if (sec.bars) {
      const max = Math.max(1, ...sec.bars.map(b => b.value));
      const colours = [PDF_C.green, PDF_C.gold, PDF_C.red, PDF_C.blue, PDF_C.purple];
      sec.bars.forEach((b, i) => {
        room(70);
        pdfText(b.label, M, y + 22, { size: 22, max: inner - 260 });
        pdfText(b.text, W - M, y + 22, { size: 22, weight: 800, align: 'right' });
        pdfBox(M, y + 34, inner, 18, 9, PDF_C.soft);
        if (b.value > 0) pdfBox(M, y + 34, Math.max(18, inner * b.value / max), 18, 9, colours[i % colours.length]);
        y += 72;
      });
      if (!sec.bars.length) { pdfText(sec.empty || 'Nothing to show yet.', M, y + 22, { colour: PDF_C.muted }); y += 50; }
      y += 30;
      continue;
    }

    const total = sec.cols.reduce((s, c) => s + c.w, 0);
    const widths = sec.cols.map(c => c.w / total * inner);
    const size = spec.landscape ? 19 : 21;
    const layout = (cells, weight) => cells.map((cell, i) =>
      sec.cols[i].align === 'right' ? [String(cell)] : pdfLines(cell, size, i === 0 && weight < 800 ? 700 : weight, widths[i] - 18));
    const height = (cells, weight = 400) => Math.max(52, Math.max(...layout(cells, weight).map(l => l.length)) * (size + 8) + 24);
    const row = (cells, fill, colour, weight) => {
      const lines = layout(cells, weight), h = height(cells, weight);
      pdfBox(M, y, inner, h, 8, fill);
      let x = M;
      lines.forEach((cellLines, i) => {
        const right = sec.cols[i].align === 'right';
        cellLines.forEach((line, n) => pdfText(line, right ? x + widths[i] - 8 : x + 12, y + 26 + size * .36 + n * (size + 8),
          { size, weight: i === 0 && weight < 800 ? 700 : weight, colour, align: right ? 'right' : 'left', max: widths[i] - 14, fit: right }));
        x += widths[i];
      });
      y += h + 4;
    };
    const headRow = () => row(sec.cols.map(c => c.label), PDF_C.dark, '#fff', 800);
    headRow();
    sec.rows.forEach((cells, i) => {
      if (!room(height(cells) + 4)) headRow();
      row(cells, i % 2 ? '#FFF7DD' : PDF_C.soft, PDF_C.ink, 400);
    });
    if (!sec.rows.length) { pdfText(sec.empty || 'Nothing to show yet.', M + 12, y + 36, { colour: PDF_C.muted }); y += 60; }
    if (sec.foot && sec.rows.length) { if (!room(60)) headRow(); row(sec.foot, PDF_C.gold, PDF_C.dark, 800); }
    y += 48;
  }

  const printed = new Date().toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' });
  pages.forEach((canvas, i) => {
    ctxRef = canvas.getContext('2d');
    pdfStripes(0, H - 52, W);
    pdfText(`Made with Duka Debt · ${printed}`, M, H - 72, { size: 19, colour: PDF_C.muted });
    pdfText(`Page ${i + 1} of ${pages.length}`, W - M, H - 72, { size: 19, colour: PDF_C.muted, align: 'right' });
  });

  return pagesToPdf(pages, spec.landscape);
}

// Each page is stored as one sharp picture inside a standard A4 PDF.
function pagesToPdf(canvases, landscape) {
  const [pw, ph] = landscape ? [842, 595] : [595, 842];
  const enc = new TextEncoder();
  const parts = [], offsets = [];
  let length = 0;
  const push = data => { const b = typeof data === 'string' ? enc.encode(data) : data; parts.push(b); length += b.length; };
  const obj = (id, dict, stream) => {
    offsets[id] = length;
    push(`${id} 0 obj\n${dict}\n`);
    if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); }
    push('endobj\n');
  };
  push('%PDF-1.4\n');
  const kids = canvases.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${canvases.length} >>`);
  canvases.forEach((canvas, i) => {
    const page = 3 + i * 3, content = page + 1, image = page + 2;
    const bin = atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]);
    const jpg = Uint8Array.from(bin, ch => ch.charCodeAt(0));
    const draw = enc.encode(`q ${pw} 0 0 ${ph} 0 0 cm /Im Do Q`);
    obj(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im ${image} 0 R >> >> /Contents ${content} 0 R >>`);
    obj(content, `<< /Length ${draw.length} >>`, draw);
    obj(image, `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg);
  });
  const count = 3 + canvases.length * 3, xref = length;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let id = 1; id < count; id++) push(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

async function downloadReport(spec) {
  try {
    const url = URL.createObjectURL(await buildReport(spec));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${spec.filename}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast('PDF downloaded');
  } catch (e) {
    console.error(e);
    toast('Could not make the PDF. Please try again.', 'error');
  }
}

// ---------- The reports ----------
const pdfDate = d => new Date(d).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' });
const pdfShop = () => getShopName() || 'My shop';

function customersReport() {
  const list = [...state.customers].sort((a, b) => totalOwed(b) - totalOwed(a));
  downloadReport({
    title: 'Customer balances', subtitle: `${pdfShop()} · ${pdfDate(Date.now())}`, filename: 'duka-debt-customers',
    stats: [{ label: 'Customers', value: String(list.length) }, { label: 'Still owing', value: String(list.filter(c => totalOwed(c) > 0).length) }, { label: 'Total owed', value: money(grandTotal()) }],
    sections: [{ heading: 'Every customer', cols: [{ label: 'Customer', w: 5 }, { label: 'Phone', w: 3 }, { label: 'Balance', w: 2.5, align: 'right' }],
      rows: list.map(c => [c.name, c.phone || '—', money(totalOwed(c))]), foot: ['Total', '', money(grandTotal())], empty: 'No customers yet.' }],
  });
}

function allRecordsReport() {
  const rows = [];
  state.customers.forEach(c => c.debts.forEach(d => rows.push({ c, d })));
  rows.sort((a, b) => new Date(b.d.created_at) - new Date(a.d.created_at));
  const given = rows.reduce((s, r) => s + Number(r.d.amount), 0);
  downloadReport({
    title: 'All debt records', subtitle: `${pdfShop()} · ${pdfDate(Date.now())}`, filename: 'duka-debt-all-records', landscape: true,
    stats: [{ label: 'Still owed', value: money(grandTotal()) }, { label: 'Credit given', value: money(given) }, { label: 'Paid back', value: money(given - grandTotal()) }],
    sections: [{ heading: 'Records, newest first', cols: [{ label: 'Customer', w: 3 }, { label: 'Phone', w: 2.2 }, { label: 'Date', w: 2 }, { label: 'Item', w: 3.5 }, { label: 'Amount', w: 1.8, align: 'right' }, { label: 'Paid', w: 1.8, align: 'right' }, { label: 'Balance', w: 1.8, align: 'right' }],
      rows: rows.map(({ c, d }) => [c.name, c.phone || '—', pdfDate(d.created_at), d.description || 'Debt', money(d.amount), money(Number(d.amount) - debtRemaining(d)), money(debtRemaining(d))]),
      foot: ['Total', '', '', '', money(given), money(given - grandTotal()), money(grandTotal())], empty: 'No debts recorded yet.' }],
  });
}

function statementReport(c) {
  const open = c.debts.filter(d => debtRemaining(d) > 0).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  downloadReport({
    title: `Statement for ${c.name}`, subtitle: `${pdfShop()} · ${pdfDate(Date.now())}`, filename: `statement-${safeFileSlug(c.name) || 'customer'}`,
    stats: [{ label: 'Total to pay', value: money(totalOwed(c)) }, { label: 'Unpaid items', value: String(open.length) }],
    sections: [{ heading: 'What is still owed', cols: [{ label: 'Date', w: 2.2 }, { label: 'Item', w: 4 }, { label: 'Amount', w: 2, align: 'right' }, { label: 'Balance', w: 2, align: 'right' }],
      rows: open.map(d => [pdfDate(d.created_at), d.description || 'Debt', money(d.amount), money(debtRemaining(d))]),
      foot: ['Total', '', '', money(totalOwed(c))], empty: 'Nothing is owed. Thank you!' }],
  });
}

function chamaReport(year) {
  const name = getChamaName() || 'Mama Chama';
  const members = state.chama.members;
  const grand = members.reduce((s, m) => s + chamaMemberYearTotal(m.id, year), 0);
  const month = i => members.reduce((s, m) => { const p = findPayment(m.id, year, i + 1); return s + (p && p.paid ? Number(p.amount) : 0); }, 0);
  const plain = n => Number(n).toLocaleString('en-KE');
  downloadReport({
    title: `${name} ${year}`, subtitle: `Mama Chama contribution record${getShopName() ? ' · ' + getShopName() : ''} · amounts in KSh`,
    filename: `${safeFileSlug(name) || 'mama-chama'}-${year}`, landscape: true,
    stats: [{ label: 'Members', value: String(members.length) }, { label: 'Year', value: String(year) }, { label: 'Total collected', value: money(grand) }],
    sections: [{ heading: 'Contributions month by month',
      cols: [{ label: 'Member', w: 3 }, ...MONTH_SHORT.map(m => ({ label: m, w: 1.15, align: 'right' })), { label: 'Total', w: 1.8, align: 'right' }],
      rows: members.map(m => [m.name, ...MONTH_SHORT.map((_, i) => { const p = findPayment(m.id, year, i + 1); return p && p.paid ? plain(p.amount) : '—'; }), plain(chamaMemberYearTotal(m.id, year))]),
      foot: ['Total', ...MONTH_SHORT.map((_, i) => plain(month(i))), plain(grand)], empty: 'No members yet.' }],
  });
}
