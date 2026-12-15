/* =========================================================
   WarungLedger — storage.js
   LocalStorage + UI + Utils + Charts helper
   ========================================================= */
window.WL = window.WL || {};

/* ---------- KEYS & DEFAULT ---------- */
WL.KEYS = {
  SETTINGS: 'wl_settings_v1',
  TRANSACTIONS: 'wl_transactions_v1',
  CASHFLOWS: 'wl_cashflows_v1'
};

WL.DEFAULT_SETTINGS = {
  businessName: '',
  businessType: '',
  ownerName: '',
  currency: 'IDR',
  firstVisitSeen: false,
  setupDone: false,
  theme: 'light'
};

/* ---------- BUSINESS TYPES & CATEGORIES ---------- */
WL.BUSINESS_TYPES = [
  { id: 'sembako', label: 'Warung Sembako' },
  { id: 'makanan', label: 'Warung Makan & Minuman' },
  { id: 'rumahan', label: 'Usaha Rumahan' },
  { id: 'toko', label: 'Toko Kecil' },
  { id: 'umum', label: 'Usaha Umum' }
];

WL.CATEGORIES = {
  sembako: {
    income: ['Penjualan Sembako', 'Penjualan Minuman', 'Pemasukan Tambahan', 'Pembayaran Piutang', 'Pemasukan Lainnya'],
    expense: ['Pembelian Stok Barang', 'Tagihan Listrik & Air', 'Biaya Operasional', 'Pembayaran Utang', 'Pengeluaran Lainnya']
  },
  makanan: {
    income: ['Penjualan Makanan', 'Penjualan Minuman', 'Pemasukan Tambahan', 'Pembayaran Piutang', 'Pemasukan Lainnya'],
    expense: ['Pembelian Bahan Baku', 'Tagihan Listrik & Air', 'Biaya Operasional', 'Pembayaran Utang', 'Pengeluaran Lainnya']
  },
  rumahan: {
    income: ['Penjualan Produk', 'Pendapatan Jasa', 'Pemasukan Tambahan', 'Pembayaran Piutang', 'Pemasukan Lainnya'],
    expense: ['Pembelian Bahan Baku', 'Tagihan Listrik & Air', 'Biaya Operasional', 'Pembayaran Utang', 'Pengeluaran Lainnya']
  },
  toko: {
    income: ['Penjualan Barang', 'Penjualan Minuman', 'Pemasukan Tambahan', 'Pembayaran Piutang', 'Pemasukan Lainnya'],
    expense: ['Pembelian Stok Barang', 'Tagihan Listrik & Air', 'Biaya Operasional', 'Pembayaran Utang', 'Pengeluaran Lainnya']
  },
  umum: {
    income: ['Penjualan', 'Pendapatan Jasa', 'Pemasukan Tambahan', 'Pembayaran Piutang', 'Pemasukan Lainnya'],
    expense: ['Pembelian Stok/Bahan', 'Tagihan Listrik & Air', 'Biaya Operasional', 'Pembayaran Utang', 'Pengeluaran Lainnya']
  }
};

WL.getCategories = function(type, kind) {
  const t = WL.CATEGORIES[type] || WL.CATEGORIES.umum;
  return t[kind] || [];
};

/* ---------- STORAGE CORE ---------- */
WL.Storage = {
  _safeGet(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (e) {
      console.warn('[WL] Gagal membaca storage:', key, e);
      return fallback;
    }
  },
  _safeSet(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn('[WL] Gagal menyimpan storage:', key, e);
      WL.UI && WL.UI.toast('Penyimpanan browser penuh atau tidak tersedia', 'error');
      return false;
    }
  },

  getSettings() {
    const s = this._safeGet(WL.KEYS.SETTINGS, null);
    if (!s || typeof s !== 'object') return { ...WL.DEFAULT_SETTINGS };
    return { ...WL.DEFAULT_SETTINGS, ...s };
  },
  saveSettings(s) {
    return this._safeSet(WL.KEYS.SETTINGS, { ...WL.DEFAULT_SETTINGS, ...s });
  },
  patchSettings(patch) {
    const s = this.getSettings();
    return this.saveSettings({ ...s, ...patch });
  },

  getTransactions() {
    const list = this._safeGet(WL.KEYS.TRANSACTIONS, []);
    if (!Array.isArray(list)) return [];
    return list.filter(t =>
      t && typeof t === 'object' &&
      typeof t.id === 'string' &&
      (t.type === 'income' || t.type === 'expense') &&
      typeof t.amount === 'number' && isFinite(t.amount) &&
      typeof t.date === 'string'
    );
  },
  saveTransactions(list) {
    return this._safeSet(WL.KEYS.TRANSACTIONS, list);
  },
  addTransaction(tx) {
    const list = this.getTransactions();
    list.push(tx);
    this.saveTransactions(list);
    return tx;
  },
  updateTransaction(id, data) {
    const list = this.getTransactions();
    const idx = list.findIndex(t => t.id === id);
    if (idx === -1) return false;
    list[idx] = { ...list[idx], ...data };
    this.saveTransactions(list);
    return true;
  },
  deleteTransaction(id) {
    const list = this.getTransactions();
    const next = list.filter(t => t.id !== id);
    if (next.length === list.length) return false;
    this.saveTransactions(next);
    return true;
  },
  getTransactionById(id) {
    return this.getTransactions().find(t => t.id === id) || null;
  },
  clearDemoTransactions() {
    const list = this.getTransactions().filter(t => !t.isDemo);
    this.saveTransactions(list);
  },

  getCashflows() {
    const list = this._safeGet(WL.KEYS.CASHFLOWS, []);
    if (!Array.isArray(list)) return [];
    return list.filter(c => c && typeof c === 'object' && c.id && c.date);
  },
  saveCashflows(list) { return this._safeSet(WL.KEYS.CASHFLOWS, list); },
  addCashflow(c) {
    const list = this.getCashflows();
    list.push(c);
    this.saveCashflows(list);
    return c;
  },

  resetAll() {
    try {
      localStorage.removeItem(WL.KEYS.SETTINGS);
      localStorage.removeItem(WL.KEYS.TRANSACTIONS);
      localStorage.removeItem(WL.KEYS.CASHFLOWS);
      return true;
    } catch (e) { return false; }
  }
};

/* ---------- UTILS ---------- */
WL.Utils = {
  uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  },
  today() {
    const d = new Date();
    return this.dateToStr(d);
  },
  dateToStr(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  },
  strToDate(s) {
    if (!s || typeof s !== 'string') return new Date();
    const parts = s.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return new Date();
    return new Date(parts[0], parts[1] - 1, parts[2]);
  },
  formatRupiah(n) {
    const num = Number(n) || 0;
    return 'Rp ' + Math.round(num).toLocaleString('id-ID');
  },
  formatRupiahShort(n) {
    const num = Math.abs(Number(n) || 0);
    if (num >= 1e9) return 'Rp ' + (num / 1e9).toFixed(1).replace('.', ',') + ' M';
    if (num >= 1e6) return 'Rp ' + (num / 1e6).toFixed(1).replace('.', ',') + ' Jt';
    if (num >= 1e3) return 'Rp ' + (num / 1e3).toFixed(0) + ' Rb';
    return 'Rp ' + num;
  },
  formatDate(s) {
    const d = this.strToDate(s);
    const bulan = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    return `${d.getDate()} ${bulan[d.getMonth()]} ${d.getFullYear()}`;
  },
  formatDateLong(s) {
    const d = this.strToDate(s);
    const hari = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
    const bulan = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    return `${hari[d.getDay()]}, ${d.getDate()} ${bulan[d.getMonth()]} ${d.getFullYear()}`;
  },
  escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },
  todayStr() { return this.today(); },
  addDays(dateStr, n) {
    const d = this.strToDate(dateStr);
    d.setDate(d.getDate() + n);
    return this.dateToStr(d);
  }
};

/* ---------- UI HELPERS ---------- */
WL.UI = {
  toast(message, type) {
    type = type || 'info';
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast toast-' + type;
    el.innerHTML = '<span>' + WL.Utils.escapeHtml(message) + '</span>';
    container.appendChild(el);
    requestAnimationFrame(() => el.classList.add('toast-show'));
    setTimeout(() => {
      el.classList.remove('toast-show');
      setTimeout(() => el.remove(), 280);
    }, 3200);
  },

  openModal(id) {
    const m = document.getElementById(id);
    if (!m) return;
    m.classList.add('open');
    document.body.style.overflow = 'hidden';
  },
  closeModal(id) {
    const m = document.getElementById(id);
    if (!m) return;
    m.classList.remove('open');
    if (!document.querySelector('.modal.open')) {
      document.body.style.overflow = '';
    }
  },
  closeAllModals() {
    document.querySelectorAll('.modal.open').forEach(m => m.classList.remove('open'));
    document.body.style.overflow = '';
  },

  confirm(title, message, onConfirm) {
    const t = document.getElementById('confirm-title');
    const m = document.getElementById('confirm-message');
    const ok = document.getElementById('confirm-ok');
    if (!t || !m || !ok) { if (onConfirm) onConfirm(); return; }
    t.textContent = title || 'Konfirmasi';
    m.textContent = message || 'Apakah Anda yakin?';
    const handler = () => {
      ok.removeEventListener('click', handler);
      WL.UI.closeModal('confirm-modal');
      if (onConfirm) onConfirm();
    };
    ok.addEventListener('click', handler);
    WL.UI.openModal('confirm-modal');
  },

  emptyState(title, text) {
    return '<div class="empty-state">' +
      '<div class="empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7h18M3 12h18M3 17h10"/></svg></div>' +
      '<div class="empty-title">' + WL.Utils.escapeHtml(title || 'Belum ada data') + '</div>' +
      '<div class="empty-text">' + WL.Utils.escapeHtml(text || '') + '</div>' +
      '</div>';
  }
};

/* ---------- CHARTS HELPER ---------- */
WL.Charts = {};
WL.Utils.createChart = function(id, config) {
  const canvas = document.getElementById(id);
  if (!canvas) return null;
  if (typeof Chart === 'undefined') {
    console.warn('[WL] Chart.js belum siap');
    return null;
  }
  if (WL.Charts[id]) {
    try { WL.Charts[id].destroy(); } catch (e) {}
    delete WL.Charts[id];
  }
  const ctx = canvas.getContext('2d');
  WL.Charts[id] = new Chart(ctx, config);
  return WL.Charts[id];
};

/* ---------- DEMO SEEDER ---------- */
WL.seedDemoTransactions = function() {
  const today = WL.Utils.today();
  const y1 = WL.Utils.addDays(today, -1);
  const y2 = WL.Utils.addDays(today, -2);
  const y3 = WL.Utils.addDays(today, -3);
  const settings = WL.Storage.getSettings();
  const btype = settings.businessType || 'umum';
  const incCats = WL.getCategories(btype, 'income');
  const expCats = WL.getCategories(btype, 'expense');

  const demo = [
    { id: WL.Utils.uid('tx'), name: 'Penjualan Harian (DEMO)', type: 'income', category: incCats[0] || 'Penjualan', amount: 850000, date: today, paymentMethod: 'Cash', note: 'Data contoh — bisa dihapus', isDemo: true, createdAt: Date.now() },
    { id: WL.Utils.uid('tx'), name: 'Penjualan Sore (DEMO)', type: 'income', category: incCats[1] || incCats[0] || 'Penjualan', amount: 420000, date: today, paymentMethod: 'Cash', note: 'Data contoh — bisa dihapus', isDemo: true, createdAt: Date.now() - 1000 },
    { id: WL.Utils.uid('tx'), name: 'Penjualan Kemarin (DEMO)', type: 'income', category: incCats[0] || 'Penjualan', amount: 960000, date: y1, paymentMethod: 'Cash', note: 'Data contoh', isDemo: true, createdAt: Date.now() - 2000 },
    { id: WL.Utils.uid('tx'), name: 'Stok Barang (DEMO)', type: 'expense', category: expCats[0] || 'Pembelian Stok', amount: 450000, date: today, paymentMethod: 'Transfer', note: 'Data contoh — bisa dihapus', isDemo: true, createdAt: Date.now() - 3000 },
    { id: WL.Utils.uid('tx'), name: 'Listrik & Air (DEMO)', type: 'expense', category: expCats[1] || 'Tagihan Listrik & Air', amount: 180000, date: y1, paymentMethod: 'Transfer', note: 'Data contoh', isDemo: true, createdAt: Date.now() - 4000 },
    { id: WL.Utils.uid('tx'), name: 'Operasional (DEMO)', type: 'expense', category: expCats[2] || 'Biaya Operasional', amount: 75000, date: y2, paymentMethod: 'Cash', note: 'Data contoh', isDemo: true, createdAt: Date.now() - 5000 }
  ];
  const existing = WL.Storage.getTransactions();
  // Hapus demo lama dulu supaya tidak duplikat
  const cleaned = existing.filter(t => !t.isDemo);
  WL.Storage.saveTransactions(cleaned.concat(demo));
  return demo.length;
};