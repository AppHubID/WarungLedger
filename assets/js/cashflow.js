/* =========================================================
   WarungLedger — cashflow.js
   Penutupan kas harian
   ========================================================= */
(function() {
  const U = WL.Utils;
  const S = WL.Storage;
  const F = WL.Finance;
  const UI = WL.UI;

  const Cashflow = {
    init() {
      const btn = document.getElementById('cf-open-close');
      if (btn) btn.addEventListener('click', () => this.openCloseModal());
      const save = document.getElementById('cf-save');
      if (save) save.addEventListener('click', () => this.saveClose());
      const actual = document.getElementById('cf-actual');
      if (actual) actual.addEventListener('input', () => this.updateDiff());
    },

    render() {
      this.renderStats();
      this.renderHistory();
    },

    renderStats() {
      const c = document.getElementById('cf-stats');
      if (!c) return;
      const balance = F.balance();
      const history = S.getCashflows().slice().sort((a, b) => {
        if (a.date === b.date) return (b.createdAt || 0) - (a.createdAt || 0);
        return a.date < b.date ? 1 : -1;
      });
      const last = history[0];
      const lastDiff = last ? (last.actualCash - last.expectedBalance) : 0;

      c.innerHTML =
        this.card('Saldo Kas Tercatat', U.formatRupiah(balance), 'balance', 'Total pemasukan − pengeluaran') +
        this.card('Total Penutupan', String(history.length) + ' kali', 'income', 'Jumlah penutupan kas tercatat') +
        this.card('Selisih Terakhir', U.formatRupiah(lastDiff), lastDiff >= 0 ? 'income' : 'expense', last ? U.formatDate(last.date) : 'Belum ada penutupan') +
        this.card('Status Hari Ini', this.todayClosed() ? 'Sudah Ditutup' : 'Belum Ditutup', this.todayClosed() ? 'income' : 'expense', U.formatDate(U.today()));
    },

    card(label, value, cls, sub) {
      return '<div class="stat-card ' + cls + '">' +
        '<div class="stat-label">' + label + '</div>' +
        '<div class="stat-value ' + cls + '">' + value + '</div>' +
        '<div class="stat-sub">' + sub + '</div>' +
      '</div>';
    },

    todayClosed() {
      const today = U.today();
      return S.getCashflows().some(c => c.date === today);
    },

    openCloseModal() {
      const today = U.today();
      const expected = F.balance();
      const summary = document.getElementById('cf-modal-summary');
      summary.innerHTML =
        '<div class="cashflow-row"><span>Tanggal</span><strong>' + U.formatDateLong(today) + '</strong></div>' +
        '<div class="cashflow-row"><span>Saldo tercatat</span><strong>' + U.formatRupiah(expected) + '</strong></div>';

      document.getElementById('cf-actual').value = '';
      document.getElementById('cf-note').value = '';
      const diffEl = document.getElementById('cf-diff');
      diffEl.className = 'cashflow-diff';
      diffEl.textContent = 'Masukkan jumlah uang tunai aktual untuk melihat selisih.';

      // Bind input sekali (sudah di init)
      UI.openModal('cashflow-modal');
    },

    updateDiff() {
      const actual = Number(document.getElementById('cf-actual').value) || 0;
      const expected = F.balance();
      const diff = actual - expected;
      const el = document.getElementById('cf-diff');
      if (!el) return;
      el.className = 'cashflow-diff ' + (diff === 0 ? 'match' : diff > 0 ? 'surplus' : 'deficit');
      const label = diff === 0 ? 'Sesuai' : diff > 0 ? 'Surplus' : 'Defisit';
      el.innerHTML = label + ': <strong>' + U.formatRupiah(Math.abs(diff)) + '</strong> (Saldo catatan: ' + U.formatRupiah(expected) + ')';
    },

    saveClose() {
      const actual = Number(document.getElementById('cf-actual').value);
      if (!isFinite(actual) || actual < 0) {
        UI.toast('Masukkan jumlah uang tunai yang valid', 'error');
        return;
      }
      const expected = F.balance();
      const date = U.today();
      const note = document.getElementById('cf-note').value.trim();
      S.addCashflow({
        id: U.uid('cf'),
        date: date,
        expectedBalance: expected,
        actualCash: actual,
        difference: actual - expected,
        note: note,
        createdAt: Date.now()
      });
      UI.closeModal('cashflow-modal');
      UI.toast('Penutupan kas berhasil disimpan', 'success');
      WL.App && WL.App.refresh();
    },

    renderHistory() {
      const c = document.getElementById('cf-history');
      if (!c) return;
      const list = S.getCashflows().slice().sort((a, b) => {
        if (a.date === b.date) return (b.createdAt || 0) - (a.createdAt || 0);
        return a.date < b.date ? 1 : -1;
      });
      if (list.length === 0) {
        c.innerHTML = UI.emptyState('Belum ada penutupan kas', 'Klik "Tutup Kas Hari Ini" untuk memulai.');
        return;
      }
      c.innerHTML = '<div class="table-wrap"><table class="tbl">' +
        '<thead><tr><th>Tanggal</th><th style="text-align:right">Saldo Catatan</th><th style="text-align:right">Uang Aktual</th><th style="text-align:right">Selisih</th><th>Catatan</th></tr></thead>' +
        '<tbody>' + list.map(cf => {
          const cls = cf.difference === 0 ? 'income' : cf.difference > 0 ? 'income' : 'expense';
          const sign = cf.difference > 0 ? '+' : '';
          return '<tr>' +
            '<td>' + U.formatDate(cf.date) + '</td>' +
            '<td style="text-align:right">' + U.formatRupiah(cf.expectedBalance) + '</td>' +
            '<td style="text-align:right">' + U.formatRupiah(cf.actualCash) + '</td>' +
            '<td style="text-align:right"><span class="tx-amount ' + cls + '">' + sign + U.formatRupiah(cf.difference) + '</span></td>' +
            '<td>' + U.escapeHtml(cf.note || '-') + '</td>' +
          '</tr>';
        }).join('') + '</tbody></table></div>';
    }
  };

  WL.Cashflow = Cashflow;
})();