/* =========================================================
   WarungLedger — transactions.js
   CRUD transaksi + filter + detail
   ========================================================= */
(function() {
  const U = WL.Utils;
  const S = WL.Storage;
  const F = WL.Finance;
  const UI = WL.UI;

  let currentTxId = null;

  const Transactions = {
    init() {
      this.bindButtons();
      this.bindFilters();
      this.bindForm();
      this.bindModalEvents();
      this.bindDetailEdit();
    },

    bindButtons() {
      const ai = document.getElementById('tx-add-income');
      const ae = document.getElementById('tx-add-expense');
      if (ai) ai.addEventListener('click', () => this.openModal('income'));
      if (ae) ae.addEventListener('click', () => this.openModal('expense'));
    },

    bindFilters() {
      const ids = ['tx-search','tx-type-filter','tx-category-filter','tx-date-from','tx-date-to','tx-sort'];
      ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', () => this.renderList());
      });
      const reset = document.getElementById('tx-reset-filter');
      if (reset) reset.addEventListener('click', () => {
        document.getElementById('tx-search').value = '';
        document.getElementById('tx-type-filter').value = 'all';
        document.getElementById('tx-category-filter').value = 'all';
        document.getElementById('tx-date-from').value = '';
        document.getElementById('tx-date-to').value = '';
        document.getElementById('tx-sort').value = 'date-desc';
        this.renderList();
      });
    },

    bindForm() {
      // Type toggle
      document.querySelectorAll('.type-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          const type = btn.dataset.type;
          document.getElementById('tx-type').value = type;
          this.populateCategories(type);
        });
      });
      const save = document.getElementById('tx-save');
      if (save) save.addEventListener('click', () => this.saveForm());
    },

    bindModalEvents() {
      document.querySelectorAll('[data-close]').forEach(el => {
        el.addEventListener('click', () => {
          const modal = el.closest('.modal');
          if (modal) UI.closeModal(modal.id);
        });
      });
    },

    bindDetailEdit() {
      const btn = document.getElementById('detail-edit');
      if (btn) btn.addEventListener('click', () => {
        if (!currentTxId) return;
        const tx = S.getTransactionById(currentTxId);
        UI.closeModal('detail-modal');
        if (tx) this.openModalForEdit(tx);
      });
    },

    populateCategories(type) {
      const sel = document.getElementById('tx-category');
      if (!sel) return;
      const settings = S.getSettings();
      const btype = settings.businessType || 'umum';
      const cats = WL.getCategories(btype, type);
      sel.innerHTML = '<option value="">Pilih kategori</option>' +
        cats.map(c => '<option value="' + U.escapeHtml(c) + '">' + U.escapeHtml(c) + '</option>').join('');
    },

    openModal(type) {
      if (!WL.Protection.checkLimitOrWarn(type)) return;
      currentTxId = null;
      document.getElementById('tx-modal-title').textContent = type === 'income' ? 'Tambah Pemasukan' : 'Tambah Pengeluaran';
      document.getElementById('tx-id').value = '';
      document.getElementById('tx-name').value = '';
      document.getElementById('tx-amount').value = '';
      document.getElementById('tx-date').value = U.today();
      document.getElementById('tx-payment').value = 'Cash';
      document.getElementById('tx-note').value = '';
      document.getElementById('tx-type').value = type;
      document.querySelectorAll('.type-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.type === type);
      });
      this.populateCategories(type);
      UI.openModal('transaction-modal');
    },

    openModalForEdit(tx) {
      currentTxId = tx.id;
      document.getElementById('tx-modal-title').textContent = 'Edit Transaksi';
      document.getElementById('tx-id').value = tx.id;
      document.getElementById('tx-name').value = tx.name || '';
      document.getElementById('tx-amount').value = tx.amount || '';
      document.getElementById('tx-date').value = tx.date || U.today();
      document.getElementById('tx-payment').value = tx.paymentMethod || 'Cash';
      document.getElementById('tx-note').value = tx.note || '';
      document.getElementById('tx-type').value = tx.type;
      document.querySelectorAll('.type-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.type === tx.type);
      });
      this.populateCategories(tx.type);
      // set category setelah populate
      setTimeout(() => {
        const sel = document.getElementById('tx-category');
        if (sel) sel.value = tx.category || '';
      }, 0);
      UI.openModal('transaction-modal');
    },

    saveForm() {
      const type = document.getElementById('tx-type').value;
      const name = document.getElementById('tx-name').value.trim();
      const category = document.getElementById('tx-category').value;
      const amount = Number(document.getElementById('tx-amount').value);
      const date = document.getElementById('tx-date').value;
      const payment = document.getElementById('tx-payment').value;
      const note = document.getElementById('tx-note').value.trim();
      const id = document.getElementById('tx-id').value;

      if (!type) { UI.toast('Jenis transaksi tidak valid', 'error'); return; }
      if (!name) { UI.toast('Nama transaksi wajib diisi', 'error'); return; }
      if (!category) { UI.toast('Pilih kategori', 'error'); return; }
      if (!amount || amount <= 0) { UI.toast('Nominal harus lebih dari 0', 'error'); return; }
      if (!date) { UI.toast('Tanggal wajib diisi', 'error'); return; }

      if (id) {
        // Edit — batas demo tidak dihitung ulang karena hanya mengubah data
        S.updateTransaction(id, {
          type, name, category, amount, date,
          paymentMethod: payment, note
        });
        UI.toast('Transaksi berhasil diubah', 'success');
      } else {
        if (!WL.Protection.canAdd(type)) {
          const lbl = type === 'income' ? 'Pemasukan' : 'Pengeluaran';
          UI.toast(`Batas demo: maksimal 10 transaksi ${lbl}.`, 'warning');
          return;
        }
        S.addTransaction({
          id: U.uid('tx'),
          type, name, category, amount, date,
          paymentMethod: payment, note,
          isDemo: false,
          createdAt: Date.now()
        });
        UI.toast('Transaksi berhasil ditambahkan', 'success');
      }
      UI.closeModal('transaction-modal');
      WL.App && WL.App.refresh();
    },

    render() {
      this.populateCategoryFilter();
      this.renderList();
    },

    populateCategoryFilter() {
      const sel = document.getElementById('tx-category-filter');
      if (!sel) return;
      const settings = S.getSettings();
      const btype = settings.businessType || 'umum';
      const inc = WL.getCategories(btype, 'income');
      const exp = WL.getCategories(btype, 'expense');
      const all = Array.from(new Set(inc.concat(exp)));
      const cur = sel.value || 'all';
      sel.innerHTML = '<option value="all">Semua Kategori</option>' +
        all.map(c => '<option value="' + U.escapeHtml(c) + '">' + U.escapeHtml(c) + '</option>').join('');
      if (all.includes(cur)) sel.value = cur;
    },

    renderList() {
      const container = document.getElementById('tx-list');
      if (!container) return;
      const opts = {
        search: (document.getElementById('tx-search') || {}).value || '',
        type: (document.getElementById('tx-type-filter') || {}).value || 'all',
        category: (document.getElementById('tx-category-filter') || {}).value || 'all',
        from: (document.getElementById('tx-date-from') || {}).value || '',
        to: (document.getElementById('tx-date-to') || {}).value || '',
        sort: (document.getElementById('tx-sort') || {}).value || 'date-desc'
      };
      const list = F.filterTransactions(opts);
      if (list.length === 0) {
        container.innerHTML = UI.emptyState('Tidak ada transaksi', 'Ubah filter atau tambah transaksi baru.');
        return;
      }
      container.innerHTML = '<div class="table-wrap"><table class="tbl">' +
        '<thead><tr><th>Tanggal</th><th>Transaksi</th><th>Kategori</th><th>Metode</th><th style="text-align:right">Nominal</th><th style="text-align:right">Aksi</th></tr></thead>' +
        '<tbody>' + list.map(t => this.row(t)).join('') + '</tbody>' +
      '</table></div>';

      // bind row actions
      container.querySelectorAll('[data-tx-action]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const action = btn.dataset.txAction;
          const id = btn.dataset.id;
          if (action === 'detail') this.showDetail(id);
          if (action === 'edit') {
            const tx = S.getTransactionById(id);
            if (tx) this.openModalForEdit(tx);
          }
          if (action === 'delete') this.confirmDelete(id);
        });
      });
    },

    row(t) {
      const cls = t.type === 'income' ? 'income' : 'expense';
      const sign = t.type === 'income' ? '+' : '−';
      const demoTag = t.isDemo ? ' <span style="font-size:9px;color:#c9a227;font-weight:700">DEMO</span>' : '';
      return '<tr data-id="' + t.id + '">' +
        '<td style="white-space:nowrap">' + U.formatDate(t.date) + '</td>' +
        '<td><div class="tx-name">' + U.escapeHtml(t.name) + demoTag + '</div></td>' +
        '<td><div class="tx-cat">' + U.escapeHtml(t.category) + '</div></td>' +
        '<td style="white-space:nowrap"><span class="tx-cat">' + U.escapeHtml(t.paymentMethod || '-') + '</span></td>' +
        '<td style="text-align:right"><span class="tx-amount ' + cls + '">' + sign + ' ' + U.formatRupiah(t.amount) + '</span></td>' +
        '<td style="text-align:right"><div class="tx-actions">' +
          '<button class="tx-btn" data-tx-action="detail" data-id="' + t.id + '" title="Detail">👁</button>' +
          '<button class="tx-btn" data-tx-action="edit" data-id="' + t.id + '" title="Edit">✎</button>' +
          '<button class="tx-btn danger" data-tx-action="delete" data-id="' + t.id + '" title="Hapus">🗑</button>' +
        '</div></td>' +
      '</tr>';
    },

    showDetail(id) {
      const tx = S.getTransactionById(id);
      if (!tx) return;
      currentTxId = id;
      const body = document.getElementById('detail-body');
      const cls = tx.type === 'income' ? 'income' : 'expense';
      body.innerHTML =
        '<div class="about-list">' +
          '<div><span>Nama</span><strong>' + U.escapeHtml(tx.name) + '</strong></div>' +
          '<div><span>Jenis</span><strong>' + (tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran') + '</strong></div>' +
          '<div><span>Kategori</span><strong>' + U.escapeHtml(tx.category) + '</strong></div>' +
          '<div><span>Nominal</span><strong class="tx-amount ' + cls + '">' + U.formatRupiah(tx.amount) + '</strong></div>' +
          '<div><span>Tanggal</span><strong>' + U.formatDateLong(tx.date) + '</strong></div>' +
          '<div><span>Metode</span><strong>' + U.escapeHtml(tx.paymentMethod || '-') + '</strong></div>' +
          (tx.note ? '<div><span>Catatan</span><strong>' + U.escapeHtml(tx.note) + '</strong></div>' : '') +
          (tx.isDemo ? '<div><span>Label</span><strong style="color:#c9a227">DEMO</strong></div>' : '') +
        '</div>';
      UI.openModal('detail-modal');
    },

    confirmDelete(id) {
      const tx = S.getTransactionById(id);
      if (!tx) return;
      UI.confirm(
        'Hapus Transaksi',
        `Yakin ingin menghapus "${tx.name}"? Tindakan ini tidak dapat dibatalkan.`,
        () => {
          S.deleteTransaction(id);
          UI.toast('Transaksi berhasil dihapus', 'success');
          WL.App && WL.App.refresh();
        }
      );
    }
  };

  WL.Transactions = Transactions;
})();