/* =========================================================
   WarungLedger — debts.js
   Halaman utang & piutang (terkunci di demo)
   ========================================================= */
(function() {
  const Debts = {
    init() { /* tidak ada event */ },

    render() {
      const c = document.getElementById('debts-content');
      if (!c) return;
      c.innerHTML =
        '<div class="locked-feature">' +
          '<div class="locked-icon">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
              '<rect x="3" y="11" width="18" height="11" rx="2"/>' +
              '<path d="M7 11V7a5 5 0 0 1 10 0v4"/>' +
            '</svg>' +
          '</div>' +
          '<h2>Fitur Terkunci</h2>' +
          '<p><strong>Utang Pelanggan</strong> dan <strong>Piutang Usaha</strong> tersedia pada versi lengkap WarungLedger.</p>' +
          '<p>Pada versi Free Demo ini, fitur tersebut belum dapat digunakan. Anda tetap dapat menggunakan fitur pembukuan utama seperti pencatatan transaksi, laporan, arus kas, dan analisis keuangan.</p>' +
          '<span class="locked-badge">FREE DEMO · TERKUNCI</span>' +
        '</div>';
    }
  };

  WL.Debts = Debts;
})();