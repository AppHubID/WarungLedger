/* =========================================================
   WarungLedger — dashboard.js
   Render dashboard dari data transaksi
   ========================================================= */
(function() {
  const U = WL.Utils;
  const S = WL.Storage;
  const F = WL.Finance;

  const Dashboard = {
    init() {
      this.bindQuickActions();
      this.bindRange();
    },

    bindQuickActions() {
      const ai = document.getElementById('dash-add-income');
      const ae = document.getElementById('dash-add-expense');
      if (ai) ai.addEventListener('click', () => WL.Transactions.openModal('income'));
      if (ae) ae.addEventListener('click', () => WL.Transactions.openModal('expense'));
    },

    bindRange() {
      const r = document.getElementById('dash-range');
      if (r) r.addEventListener('change', () => this.renderCharts());
    },

    render() {
      this.renderStats();
      this.renderCharts();
      this.renderRecent();
      this.renderCategories();
      this.renderSubtitle();
    },

    renderSubtitle() {
      const el = document.getElementById('dash-subtitle');
      const s = S.getSettings();
      if (el) {
        el.textContent = s.businessName
          ? `${U.formatDateLong(U.today())} · ${s.businessName}`
          : U.formatDateLong(U.today());
      }
    },

    renderStats() {
      const container = document.getElementById('dash-stats');
      if (!container) return;
      const todayIncome = F.todayIncome();
      const todayExpense = F.todayExpense();
      const balance = F.balance();
      const diff = todayIncome - todayExpense;
      const count = F.totalCount();

      const cards = [
        { label: 'Pemasukan Hari Ini', value: todayIncome, cls: 'income', sub: 'Total pemasukan hari ini' },
        { label: 'Pengeluaran Hari Ini', value: todayExpense, cls: 'expense', sub: 'Total pengeluaran hari ini' },
        { label: 'Saldo Kas', value: balance, cls: 'balance', sub: 'Total pemasukan − pengeluaran' },
        { label: 'Estimasi Selisih Hari Ini', value: diff, cls: diff >= 0 ? 'income' : 'expense', sub: 'Selisih pemasukan & pengeluaran' }
      ];

      container.innerHTML = cards.map(c => {
        const icon = c.cls === 'income'
          ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>'
          : c.cls === 'expense'
          ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>'
          : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9 10h6M9 14h6"/></svg>';
        return '<div class="stat-card ' + c.cls + '">' +
          '<div class="stat-icon">' + icon + '</div>' +
          '<div class="stat-label">' + c.label + '</div>' +
          '<div class="stat-value ' + c.cls + '">' + U.formatRupiah(c.value) + '</div>' +
          '<div class="stat-sub">' + c.sub + '</div>' +
        '</div>';
      }).join('');

      // Update jumlah transaksi di subtitle
      const sub = document.getElementById('dash-subtitle');
      if (sub && count >= 0) {
        // sudah ditampilkan lewat renderSubtitle
      }
    },

    renderCharts() {
      const rangeEl = document.getElementById('dash-range');
      const days = rangeEl ? Number(rangeEl.value) || 7 : 7;
      const trend = F.trendSeries(days);

      // Chart tren
      const incomeTotal = trend.income.reduce((a, b) => a + b, 0);
      const expenseTotal = trend.expense.reduce((a, b) => a + b, 0);

      U.createChart('chart-trend', {
        type: 'line',
        data: {
          labels: trend.labels,
          datasets: [
            {
              label: 'Pemasukan',
              data: trend.income,
              borderColor: '#10a374',
              backgroundColor: 'rgba(16,163,116,0.12)',
              fill: true,
              tension: 0.35,
              pointRadius: 3,
              pointBackgroundColor: '#10a374',
              borderWidth: 2
            },
            {
              label: 'Pengeluaran',
              data: trend.expense,
              borderColor: '#d64545',
              backgroundColor: 'rgba(214,69,69,0.10)',
              fill: true,
              tension: 0.35,
              pointRadius: 3,
              pointBackgroundColor: '#d64545',
              borderWidth: 2
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } },
            tooltip: {
              callbacks: {
                label: (ctx) => ctx.dataset.label + ': ' + U.formatRupiah(ctx.parsed.y)
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: { callback: (v) => U.formatRupiahShort(v), font: { size: 10 } },
              grid: { color: 'rgba(14,90,60,0.06)' }
            },
            x: { grid: { display: false }, ticks: { font: { size: 10 } } }
          }
        }
      });

      // Chart perbandingan
      U.createChart('chart-compare', {
        type: 'doughnut',
        data: {
          labels: ['Pemasukan', 'Pengeluaran'],
          datasets: [{
            data: [incomeTotal, expenseTotal],
            backgroundColor: ['#10a374', '#d64545'],
            borderWidth: 0,
            hoverOffset: 6
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '62%',
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } },
            tooltip: {
              callbacks: {
                label: (ctx) => ctx.label + ': ' + U.formatRupiah(ctx.parsed)
              }
            }
          }
        }
      });
    },

    renderRecent() {
      const container = document.getElementById('dash-recent');
      if (!container) return;
      const list = F.all().slice().sort((a, b) => {
        if (a.date === b.date) return (b.createdAt || 0) - (a.createdAt || 0);
        return a.date < b.date ? 1 : -1;
      }).slice(0, 5);

      if (list.length === 0) {
        container.innerHTML = UI.emptyState('Belum ada transaksi', 'Mulai catat pemasukan atau pengeluaran pertama Anda.');
        return;
      }

      container.innerHTML = '<div class="table-wrap"><table class="tbl"><tbody>' +
        list.map(t => this.recentRow(t)).join('') +
        '</tbody></table></div>';
    },

    recentRow(t) {
      const cls = t.type === 'income' ? 'income' : 'expense';
      const sign = t.type === 'income' ? '+' : '−';
      const demoTag = t.isDemo ? ' <span style="font-size:9px;color:#c9a227;font-weight:700">DEMO</span>' : '';
      return '<tr>' +
        '<td><div class="tx-name">' + U.escapeHtml(t.name) + demoTag + '</div>' +
        '<div class="tx-cat">' + U.escapeHtml(t.category) + ' · ' + U.formatDate(t.date) + '</div></td>' +
        '<td style="text-align:right"><span class="tx-amount ' + cls + '">' + sign + ' ' + U.formatRupiah(t.amount) + '</span></td>' +
      '</tr>';
    },

    renderCategories() {
      const container = document.getElementById('dash-categories');
      if (!container) return;
      const breakdown = F.categoryBreakdown(F.all(), 'expense').slice(0, 6);
      if (breakdown.length === 0) {
        container.innerHTML = UI.emptyState('Belum ada pengeluaran', 'Kategori pengeluaran akan muncul di sini.');
        return;
      }
      const max = breakdown[0].total || 1;
      container.innerHTML = breakdown.map(b => {
        const pct = Math.round((b.total / max) * 100);
        return '<div style="margin-bottom:10px">' +
          '<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">' +
            '<span style="color:var(--text);font-weight:500">' + U.escapeHtml(b.category) + '</span>' +
            '<span style="color:var(--text-muted);font-weight:600">' + U.formatRupiah(b.total) + '</span>' +
          '</div>' +
          '<div style="height:6px;background:var(--surface-2);border-radius:99px;overflow:hidden">' +
            '<div style="height:100%;width:' + pct + '%;background:linear-gradient(90deg,var(--danger),#e87070);border-radius:99px;transition:width .3s"></div>' +
          '</div>' +
        '</div>';
      }).join('');
    }
  };

  WL.Dashboard = Dashboard;
})();