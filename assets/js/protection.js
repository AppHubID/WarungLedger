/* =========================================================
   WarungLedger — protection.js
   Batas demo, first visit, branding, setup, limits
   ========================================================= */
(function() {
  const U = WL.Utils;
  const S = WL.Storage;
  const UI = WL.UI;

  const LIMIT_PER_TYPE = 10;

  const Protection = {
    LIMIT: LIMIT_PER_TYPE,

    init() {
      this.bindBranding();
      this.bindWelcome();
      this.bindSetup();
      this.bindFirstVisit();
    },

    /* ---------- FIRST VISIT ---------- */
    bindFirstVisit() {
      const settings = S.getSettings();
      if (!settings.firstVisitSeen) {
        UI.openModal('welcome-modal');
      } else if (!settings.setupDone) {
        UI.openModal('setup-modal');
      }
      this.updateTopbar();
    },

    bindWelcome() {
      const btn = document.getElementById('welcome-ok');
      if (!btn) return;
      btn.addEventListener('click', () => {
        S.patchSettings({ firstVisitSeen: true });
        UI.closeModal('welcome-modal');
        const settings = S.getSettings();
        if (!settings.setupDone) {
          setTimeout(() => UI.openModal('setup-modal'), 200);
        } else {
          WL.App && WL.App.refresh();
        }
      });
    },

    bindSetup() {
      const btn = document.getElementById('setup-submit');
      if (!btn) return;
      btn.addEventListener('click', () => {
        const name = (document.getElementById('setup-name') || {}).value || '';
        const type = (document.getElementById('setup-type') || {}).value || '';
        const owner = (document.getElementById('setup-owner') || {}).value || '';
        if (!name.trim()) { UI.toast('Nama usaha wajib diisi', 'error'); return; }
        if (!type) { UI.toast('Pilih jenis usaha', 'error'); return; }
        S.patchSettings({
          businessName: name.trim(),
          businessType: type,
          ownerName: owner.trim(),
          setupDone: true
        });
        // Seed demo jika belum ada transaksi sama sekali
        if (S.getTransactions().length === 0) {
          WL.seedDemoTransactions();
        }
        UI.closeModal('setup-modal');
        UI.toast('Usaha berhasil diatur', 'success');
        this.updateTopbar();
        WL.App && WL.App.refresh();
      });
    },

    updateTopbar() {
      const s = S.getSettings();
      const el = document.getElementById('topbar-business');
      const dateEl = document.getElementById('topbar-date');
      if (el) el.textContent = s.businessName || 'WarungLedger';
      if (dateEl) dateEl.textContent = U.formatDateLong(U.today());
    },

    /* ---------- LIMIT CHECK ---------- */
    canAdd(type) {
      const count = WL.Finance.countByType(type);
      return count < LIMIT_PER_TYPE;
    },
    limitInfo(type) {
      const count = WL.Finance.countByType(type);
      return { count, limit: LIMIT_PER_TYPE, remaining: Math.max(0, LIMIT_PER_TYPE - count) };
    },
    checkLimitOrWarn(type) {
      if (this.canAdd(type)) return true;
      const label = type === 'income' ? 'Pemasukan' : 'Pengeluaran';
      UI.toast(`Batas demo: maksimal ${LIMIT_PER_TYPE} transaksi ${label}. Hapus salah satu untuk menambah baru.`, 'warning');
      return false;
    },

    /* ---------- BRANDING POPUPS ---------- */
    bindBranding() {
      const apphub = document.getElementById('footer-apphub');
      if (apphub) {
        apphub.addEventListener('click', (e) => {
          e.preventDefault();
          UI.openModal('apphub-modal');
        });
      }
      const unknown = document.getElementById('footer-unknown');
      if (unknown) {
        unknown.addEventListener('click', (e) => {
          e.preventDefault();
          UI.openModal('youtube-modal');
        });
      }
    },

    /* ---------- UNUSED (placeholder untuk ekspansi) ---------- */
    isDemo() { return true; }
  };

  WL.Protection = Protection;
})();