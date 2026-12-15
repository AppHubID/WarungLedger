/* =========================================================
   WarungLedger — calendar.js
   Kalender keuangan sederhana
   ========================================================= */
(function() {
  const U = WL.Utils;
  const F = WL.Finance;
  const S = WL.Storage;

  let viewYear, viewMonth; // 0-11
  let selectedDate = U.today();

  const Calendar = {
    init() {
      const now = new Date();
      viewYear = now.getFullYear();
      viewMonth = now.getMonth();
      const prev = document.getElementById('cal-prev');
      const next = document.getElementById('cal-next');
      if (prev) prev.addEventListener('click', () => { viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } this.render(); });
      if (next) next.addEventListener('click', () => { viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } this.render(); });
    },

    render() {
      this.renderGrid();
      this.renderDetail(selectedDate);
    },

    renderGrid() {
      const label = document.getElementById('cal-month-label');
      const grid = document.getElementById('cal-grid');
      if (!label || !grid) return;
      const bulan = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
      label.textContent = bulan[viewMonth] + ' ' + viewYear;

      const firstDay = new Date(viewYear, viewMonth, 1);
      const lastDay = new Date(viewYear, viewMonth + 1, 0);
      // Senin = 0, Minggu = 6
      let startDow = firstDay.getDay();
      if (startDow === 0) startDow = 6;
      else startDow = startDow - 1;

      const totalDays = lastDay.getDate();
      const today = U.today();
      const txs = F.all();

      // Map tanggal -> ringkasan
      const dayMap = {};
      txs.forEach(t => {
        if (!dayMap[t.date]) dayMap[t.date] = { income: 0, expense: 0, count: 0 };
        if (t.type === 'income') dayMap[t.date].income += t.amount;
        else dayMap[t.date].expense += t.amount;
        dayMap[t.date].count++;
      });
      const cashflows = S.getCashflows();
      const cfDates = new Set(cashflows.map(c => c.date));

      let html = '';
      // empty cells
      for (let i = 0; i < startDow; i++) {
        html += '<div class="cal-day empty"></div>';
      }
      for (let d = 1; d <= totalDays; d++) {
        const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const isToday = dateStr === today;
        const isSelected = dateStr === selectedDate;
        const info = dayMap[dateStr];
        const hasTx = !!info;
        const hasCf = cfDates.has(dateStr);
        const classes = ['cal-day'];
        if (isToday) classes.push('today');
        if (isSelected) classes.push('selected');
        if (hasTx) classes.push('has-tx');

        let dots = '';
        if (hasTx) {
          if (info.income > 0) dots += '<span class="cal-dot income"></span>';
          if (info.expense > 0) dots += '<span class="cal-dot expense"></span>';
        }
        if (hasCf) dots += '<span class="cal-dot cashflow"></span>';

        html += '<div class="' + classes.join(' ') + '" data-date="' + dateStr + '">' +
          '<div class="cal-num">' + d + '</div>' +
          '<div class="cal-dots">' + dots + '</div>' +
        '</div>';
      }
      grid.innerHTML = html;

      grid.querySelectorAll('.cal-day[data-date]').forEach(el => {
        el.addEventListener('click', () => {
          selectedDate = el.dataset.date;
          this.render();
        });
      });
    },

    renderDetail(dateStr) {
      const c = document.getElementById('cal-detail');
      if (!c) return;
      const summary = F.dailySummary(dateStr);
      const cf = S.getCashflows().find(x => x.date === dateStr);
      const txs = F.byDate(dateStr).slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

      let html = '<div class="cal-detail-title">' + U.formatDateLong(dateStr) + '</div>';
      html += '<div class="stats-grid" style="margin-bottom:12px">' +
        '<div class="stat-card income"><div class="stat-label">Pemasukan</div><div class="stat-value income">' + U.formatRupiah(summary.income) + '</div></div>' +
        '<div class="stat-card expense"><div class="stat-label">Pengeluaran</div><div class="stat-value expense">' + U.formatRupiah(summary.expense) + '</div></div>' +
        '<div class="stat-card balance"><div class="stat-label">Selisih</div><div class="stat-value balance">' + U.formatRupiah(summary.income - summary.expense) + '</div></div>' +
        '<div class="stat-card"><div class="stat-label">Transaksi</div><div class="stat-value">' + summary.count + '</div></div>' +
      '</div>';

      if (cf) {
        html += '<div style="font-size:12px;color:var(--text-muted);margin-bottom:10px">' +
          '<strong>Penutupan kas:</strong> tercatat ' + U.formatRupiah(cf.expectedBalance) +
          ', aktual ' + U.formatRupiah(cf.actualCash) +
          ', selisih ' + U.formatRupiah(cf.difference) + '</div>';
      }

      if (txs.length > 0) {
        html += '<div class="table-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Kategori</th><th style="text-align:right">Nominal</th></tr></thead><tbody>' +
          txs.map(t => {
            const cls = t.type === 'income' ? 'income' : 'expense';
            const sign = t.type === 'income' ? '+' : '−';
            return '<tr><td>' + U.escapeHtml(t.name) + '</td><td class="tx-cat">' + U.escapeHtml(t.category) + '</td><td style="text-align:right"><span class="tx-amount ' + cls + '">' + sign + ' ' + U.formatRupiah(t.amount) + '</span></td></tr>';
          }).join('') +
          '</tbody></table></div>';
      } else {
        html += '<p class="card-desc">Tidak ada transaksi pada tanggal ini.</p>';
      }
      c.innerHTML = html;
    }
  };

  WL.Calendar = Calendar;
})();