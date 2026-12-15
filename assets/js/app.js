/* =========================================================
   WarungLedger — app.js
   Inisialisasi & navigasi
   ========================================================= */
(function() {
  const U = WL.Utils;
  const UI = WL.UI;

  const App = {
    currentPage: 'dashboard',
    pages: {},

    init() {
      this.pages = {
        dashboard: WL.Dashboard,
        transactions: WL.Transactions,
        finance: WL.FinancePage,
        cashflow: WL.Cashflow,
        reports: WL.Reports,
        analysis: WL.Analysis,
        debts: WL.Debts,
        calendar: WL.Calendar,
        settings: WL.Settings
      };

      // init modul
      WL.Dashboard.init();
      WL.Transactions.init();
      WL.FinancePage && WL.FinancePage.init && WL.FinancePage.init();
      WL.Cashflow.init();
      WL.Reports.init();
      WL.Analysis.init();
      WL.Debts.init();
      WL.Calendar.init();
      WL.Settings.init();
      WL.Protection.init();

      this.bindNavigation();
      this.bindSidebarToggle();
      this.bindModalBackdrops();

      // Halaman awal
      this.navigate('dashboard');
    },

    bindNavigation() {
      document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
          e.preventDefault();
          const page = item.dataset.page;
          if (page) this.navigate(page);
        });
      });
    },

    bindSidebarToggle() {
      const btn = document.getElementById('menu-toggle');
      const sidebar = document.getElementById('sidebar');
      const overlay = document.getElementById('sidebar-overlay');
      if (!btn || !sidebar) return;
      const open = () => { sidebar.classList.add('open'); overlay && overlay.classList.add('show'); };
      const close = () => { sidebar.classList.remove('open'); overlay && overlay.classList.remove('show'); };
      btn.addEventListener('click', () => {
        sidebar.classList.contains('open') ? close() : open();
      });
      if (overlay) overlay.addEventListener('click', close);
      // tutup saat navigasi di mobile
      document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => {
          if (window.innerWidth <= 768) close();
        });
      });
    },

    bindModalBackdrops() {
      // close pada backdrop sudah ditangani [data-close] di transactions.js,
      // tapi untuk modal yang tidak punya binding, tambahkan global
      document.querySelectorAll('.modal-backdrop').forEach(bd => {
        bd.addEventListener('click', () => {
          const modal = bd.closest('.modal');
          if (modal) UI.closeModal(modal.id);
        });
      });
    },

    navigate(pageId) {
      // update nav item active
      document.querySelectorAll('.nav-item').forEach(i => {
        i.classList.toggle('active', i.dataset.page === pageId);
      });
      // update page active
      document.querySelectorAll('.page').forEach(p => {
        p.classList.toggle('active', p.id === 'page-' + pageId);
      });
      this.currentPage = pageId;

      // render halaman
      const mod = this.pages[pageId];
      if (mod && typeof mod.render === 'function') {
        try { mod.render(); }
        catch (e) { console.error('[WL] Render error:', pageId, e); }
      }
      WL.Protection.updateTopbar();
    },

    refresh() {
      const mod = this.pages[this.currentPage];
      if (mod && typeof mod.render === 'function') {
        try { mod.render(); }
        catch (e) { console.error('[WL] Refresh error:', e); }
      }
      WL.Protection.updateTopbar();
    }
  };

  WL.App = App;

  /* =========================================================
     FinancePage — halaman "Keuangan" (didefinisikan di sini
     karena modul finance.js fokus pada perhitungan, bukan render)
     ========================================================= */
  const F = WL.Finance;
  WL.FinancePage = {
    init() { /* tidak ada event */ },

    render() {
      this.renderStats();
      this.renderHistory();
      this.renderDaily();
      this.renderMonthly();
    },

    renderStats() {
      const c = document.getElementById('fin-stats');
      if (!c) return;
      const totalInc = F.totalIncome();
      const totalExp = F.totalExpense();
      const balance = F.balance();
      const count = F.totalCount();
      c.innerHTML =
        '<div class="stat-card income"><div class="stat-label">Total Pemasukan</div><div class="stat-value income">' + U.formatRupiah(totalInc) + '</div><div class="stat-sub">'+F.countByType('income')+' transaksi</div></div>' +
        '<div class="stat-card expense"><div class="stat-label">Total Pengeluaran</div><div class="stat-value expense">' + U.formatRupiah(totalExp) + '</div><div class="stat-sub">'+F.countByType('expense')+' transaksi</div></div>' +
        '<div class="stat-card balance"><div class="stat-label">Saldo Kas</div><div class="stat-value balance">' + U.formatRupiah(balance) + '</div><div class="stat-sub">Pemasukan − Pengeluaran</div></div>' +
        '<div class="stat-card"><div class="stat-label">Total Transaksi</div><div class="stat-value">' + count + '</div><div class="stat-sub">Semua transaksi tercatat</div></div>';
    },

    renderHistory() {
      const c = document.getElementById('fin-history');
      if (!c) return;
      const hist = F.runningBalance().slice().reverse().slice(0, 12);
      if (hist.length === 0) {
        c.innerHTML = UI.emptyState('Belum ada riwayat saldo', 'Riwayat akan muncul setelah ada transaksi.');
        return;
      }
      c.innerHTML = '<div class="table-wrap"><table class="tbl">' +
        '<thead><tr><th>Tanggal</th><th>Transaksi</th><th style="text-align:right">Nominal</th><th style="text-align:right">Saldo</th></tr></thead><tbody>' +
        hist.map(h => {
          const cls = h.type === 'income' ? 'income' : 'expense';
          const sign = h.type === 'income' ? '+' : '−';
          return '<tr><td>' + U.formatDate(h.date) + '</td><td>' + U.escapeHtml(h.name) + '</td><td style="text-align:right"><span class="tx-amount ' + cls + '">' + sign + ' ' + U.formatRupiah(h.amount) + '</span></td><td style="text-align:right"><strong>' + U.formatRupiah(h.balanceAfter) + '</strong></td></tr>';
        }).join('') +
        '</tbody></table></div>';
    },

    renderDaily() {
      const c = document.getElementById('fin-daily');
      if (!c) return;
      const days = F.lastNDays(7).slice().reverse();
      const withData = days.filter(d => d.count > 0);
      if (withData.length === 0) {
        c.innerHTML = UI.emptyState('Belum ada aktivitas', '7 hari terakhir belum ada transaksi.');
        return;
      }
      c.innerHTML = '<div class="table-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th style="text-align:right">Masuk</th><th style="text-align:right">Keluar</th><th style="text-align:right">Selisih</th></tr></thead><tbody>' +
        withData.map(d => {
          const diff = d.income - d.expense;
          return '<tr><td>' + U.formatDate(d.date) + '</td><td style="text-align:right"><span class="tx-amount income">' + U.formatRupiah(d.income) + '</span></td><td style="text-align:right"><span class="tx-amount expense">' + U.formatRupiah(d.expense) + '</span></td><td style="text-align:right"><strong>' + U.formatRupiah(diff) + '</strong></td></tr>';
        }).join('') +
        '</tbody></table></div>';
    },

    renderMonthly() {
      const c = document.getElementById('fin-monthly');
      if (!c) return;
      const txs = F.all();
      const map = {};
      txs.forEach(t => {
        const prefix = (t.date || '').slice(0, 7);
        if (!prefix) return;
        if (!map[prefix]) map[prefix] = { income: 0, expense: 0, count: 0 };
        if (t.type === 'income') map[prefix].income += t.amount;
        else map[prefix].expense += t.amount;
        map[prefix].count++;
      });
      const keys = Object.keys(map).sort().reverse().slice(0, 6);
      if (keys.length === 0) {
        c.innerHTML = UI.emptyState('Belum ada ringkasan bulanan', 'Belum ada transaksi untuk diringkas.');
        return;
      }
      const bulan = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
      c.innerHTML = '<div class="table-wrap"><table class="tbl"><thead><tr><th>Bulan</th><th style="text-align:right">Masuk</th><th style="text-align:right">Keluar</th><th style="text-align:right">Selisih</th></tr></thead><tbody>' +
        keys.map(k => {
          const [y, m] = k.split('-');
          const label = bulan[Number(m) - 1] + ' ' + y;
          const d = map[k];
          return '<tr><td>' + label + '</td><td style="text-align:right"><span class="tx-amount income">' + U.formatRupiah(d.income) + '</span></td><td style="text-align:right"><span class="tx-amount expense">' + U.formatRupiah(d.expense) + '</span></td><td style="text-align:right"><strong>' + U.formatRupiah(d.income - d.expense) + '</strong></td></tr>';
        }).join('') +
        '</tbody></table></div>';
    }
  };

  /* =========================================================
     BOOT
     ========================================================= */
  document.addEventListener('DOMContentLoaded', () => {
    try {
      App.init();
    } catch (e) {
      console.error('[WL] Init error:', e);
      UI && UI.toast && UI.toast('Terjadi kesalahan saat memulai aplikasi', 'error');
    }
  });

})();