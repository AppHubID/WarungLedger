/* =========================================================
   WarungLedger — settings.js
   Pengaturan usaha & data
   ========================================================= */
(function() {
  const U = WL.Utils;
  const S = WL.Storage;
  const UI = WL.UI;

  const Settings = {
    init() {
      this.bindForm();
      this.bindActions();
    },

    bindForm() {
      const form = document.getElementById('settings-business-form');
      if (!form) return;
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = (document.getElementById('set-business-name') || {}).value.trim();
        const type = (document.getElementById('set-business-type') || {}).value;
        const owner = (document.getElementById('set-owner-name') || {}).value.trim();
        if (!name) { UI.toast('Nama usaha wajib diisi', 'error'); return; }
        S.patchSettings({
          businessName: name,
          businessType: type,
          ownerName: owner
        });
        UI.toast('Pengaturan usaha disimpan', 'success');
        WL.Protection.updateTopbar();
        WL.App && WL.App.refresh();
      });
    },

    bindActions() {
      const clearDemo = document.getElementById('set-clear-demo');
      if (clearDemo) clearDemo.addEventListener('click', () => {
        UI.confirm(
          'Hapus Data Demo',
          'Data contoh bertanda DEMO akan dihapus. Transaksi Anda tetap aman.',
          () => {
            S.clearDemoTransactions();
            UI.toast('Data demo berhasil dihapus', 'success');
            WL.App && WL.App.refresh();
          }
        );
      });

      const resetAll = document.getElementById('set-reset-all');
      if (resetAll) resetAll.addEventListener('click', () => {
        UI.confirm(
          'Hapus Seluruh Data',
          'Semua data transaksi, penutupan kas, dan pengaturan usaha akan dihapus dari browser ini. Tindakan tidak dapat dibatalkan.',
          () => {
            S.resetAll();
            UI.toast('Seluruh data berhasil dihapus', 'success');
            setTimeout(() => location.reload(), 600);
          }
        );
      });
    },

    render() {
      const s = S.getSettings();
      const name = document.getElementById('set-business-name');
      const type = document.getElementById('set-business-type');
      const owner = document.getElementById('set-owner-name');
      if (name) name.value = s.businessName || '';
      if (type) type.value = s.businessType || 'umum';
      if (owner) owner.value = s.ownerName || '';
    }
  };

  WL.Settings = Settings;
})();