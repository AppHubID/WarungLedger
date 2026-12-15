/* =========================================================
   WarungLedger — reports.js
   Laporan harian / mingguan / bulanan
   ========================================================= */
(function() {
  const U = WL.Utils;
  const F = WL.Finance;
  const UI = WL.UI;

  const Reports = {
    init() {
      const btn = document.getElementById('rep-generate');
      if (btn) btn.addEventListener('click', () => this.render());
      const period = document.getElementById('rep-period');
      if (period) period.addEventListener('change', () => this.render());
      const date = document.getElementById('rep-date');
      if (date) {
        date.value = U.today();
        date.addEventListener('change', () => this.render());
      }
    },

    getPeriodRange() {
      const period = (document.getElementById('rep-period') || {}).value || 'daily';
      const dateStr = (document.getElementById('rep-date') || {}).value || U.today();
      const base = U.strToDate(dateStr);
      let from, to, label;

      if (period === 'daily') {
        from = to = dateStr;
        label = U.formatDateLong(dateStr);
      } else if (period === 'weekly') {
        // Senin - Minggu
        const day = base.getDay(); // 0 = Minggu
        const diffToMonday = day === 0 ? -6 : 1 - day;
        const monday = new Date(base);
        monday.setDate(base.getDate() + diffToMonday);
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        from = U.dateToStr(monday);
        to = U.dateToStr(sunday);
        label = U.formatDate(from) + ' – ' + U.formatDate(to);
      } else {
        // monthly
        const y = base.getFullYear();
        const m = base.getMonth();
        const first = new Date(y, m, 1);
        const last = new Date(y, m + 1, 0);
        from = U.dateToStr(first);
        to = U.dateToStr(last);
        const bulan = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
        label = bulan[m] + ' ' + y;
      }
      return { period, from, to, label };
    },

    render() {
      const container = document.getElementById('rep-content');
      if (!container) return;
      const r = this.getPeriodRange();
      const txs = F.inRange(r.from, r.to).slice().sort((a, b) => {
        if (a.date === b.date) return (b.createdAt || 0) - (a.createdAt || 0);
        return a.date < b.date ? 1 : -1;
      });
      const income = F.totalIncome(txs);
      const expense = F.totalExpense(txs);
      const diff = income - expense;
      const cats = F.categoryBreakdown(txs, 'expense');

      const html =
        '<div class="report-watermark" style="margin-top:8px">' +
        '<div style="font-size:13px;font-weight:700;color:var(--text);margin-bottom:12px">Periode: ' + r.label + '</div>' +
        '<div class="stats-grid">' +
          this.card('Total Pemasukan', income, 'income') +
          this.card('Total Pengeluaran', expense, 'expense') +
          this.card('Estimasi Selisih', diff, diff >= 0 ? 'income' : 'expense') +
          this.card('Jumlah Transaksi', txs.length, 'balance', true) +
        '</div>' +
        '<div class="chart-wrap" style="margin-bottom:16px"><canvas id="rep-chart"></canvas></div>' +
        '<div class="card-header" style="margin-top:8px"><h3>Kategori Pengeluaran Terbesar</h3></div>' +
        (cats.length === 0
          ? '<p class="card-desc">Belum ada pengeluaran pada periode ini.</p>'
          : '<div class="table-wrap"><table class="tbl"><thead><tr><th>Kategori</th><th style="text-align:right">Total</th></tr></thead><tbody>' +
            cats.slice(0, 5).map(c => '<tr><td>' + U.escapeHtml(c.category) + '</td><td style="text-align:right"><span class="tx-amount expense">' + U.formatRupiah(c.total) + '</span></td></tr>').join('') +
            '</tbody></table></div>'
        ) +
        '<div class="card-header" style="margin-top:18px"><h3>Riwayat Transaksi</h3></div>' +
        (txs.length === 0
          ? UI.emptyState('Tidak ada transaksi', 'Tidak ada transaksi pada periode ini.')
          : '<div class="table-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>Nama</th><th>Kategori</th><th style="text-align:right">Nominal</th></tr></thead><tbody>' +
            txs.map(t => {
              const cls = t.type === 'income' ? 'income' : 'expense';
              const sign = t.type === 'income' ? '+' : '−';
              return '<tr><td>' + U.formatDate(t.date) + '</td><td>' + U.escapeHtml(t.name) + '</td><td class="tx-cat">' + U.escapeHtml(t.category) + '</td><td style="text-align:right"><span class="tx-amount ' + cls + '">' + sign + ' ' + U.formatRupiah(t.amount) + '</span></td></tr>';
            }).join('') +
            '</tbody></table></div>'
        ) +
        '</div>';

      container.innerHTML = html;

      // Chart
      this.renderChart(r, txs);
    },

    card(label, value, cls, isCount) {
      const val = isCount ? String(value) : U.formatRupiah(value);
      return '<div class="stat-card ' + cls + '">' +
        '<div class="stat-label">' + label + '</div>' +
        '<div class="stat-value ' + cls + '">' + val + '</div>' +
      '</div>';
    },

    renderChart(r, txs) {
      // buat series berdasarkan hari di periode
      const from = U.strToDate(r.from);
      const to = U.strToDate(r.to);
      const days = [];
      const cur = new Date(from);
      while (cur <= to) {
        days.push(U.dateToStr(cur));
        cur.setDate(cur.getDate() + 1);
      }
      const incomeSeries = days.map(d => F.totalIncome(txs.filter(t => t.date === d)));
      const expenseSeries = days.map(d => F.totalExpense(txs.filter(t => t.date === d)));
      const labels = days.map(d => {
        const dd = U.strToDate(d);
        return dd.getDate() + '/' + (dd.getMonth() + 1);
      });

      U.createChart('rep-chart', {
        type: 'bar',
        data: {
          labels: labels,
          datasets: [
            { label: 'Pemasukan', data: incomeSeries, backgroundColor: '#10a374', borderRadius: 6 },
            { label: 'Pengeluaran', data: expenseSeries, backgroundColor: '#d64545', borderRadius: 6 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } },
            tooltip: { callbacks: { label: (ctx) => ctx.dataset.label + ': ' + U.formatRupiah(ctx.parsed.y) } }
          },
          scales: {
            y: { beginAtZero: true, ticks: { callback: v => U.formatRupiahShort(v), font: { size: 10 } }, grid: { color: 'rgba(14,90,60,0.06)' } },
            x: { grid: { display: false }, ticks: { font: { size: 10 } } }
          }
        }
      });
    }
  };

  WL.Reports = Reports;
})();