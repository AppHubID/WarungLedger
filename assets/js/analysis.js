/* =========================================================
   WarungLedger — analysis.js
   Insight otomatis dari data transaksi
   ========================================================= */
(function() {
  const U = WL.Utils;
  const F = WL.Finance;

  const Analysis = {
    init() { /* tidak ada event khusus */ },

    render() {
      const c = document.getElementById('analysis-content');
      if (!c) return;
      const insights = this.buildInsights();
      if (insights.length === 0) {
        c.innerHTML = WL.UI.emptyState('Belum ada data', 'Tambahkan transaksi untuk melihat analisis keuangan.');
        return;
      }
      c.innerHTML = insights.map(i =>
        '<div class="insight-card">' +
          '<div class="insight-icon">' + i.icon + '</div>' +
          '<div class="insight-content">' +
            '<div class="insight-title">' + U.escapeHtml(i.title) + '</div>' +
            '<div class="insight-text">' + U.escapeHtml(i.text) + '</div>' +
          '</div>' +
        '</div>'
      ).join('');
    },

    buildInsights() {
      const txs = F.all();
      if (txs.length === 0) return [];
      const out = [];

      // 1. Kategori pengeluaran terbesar
      const expenseCats = F.categoryBreakdown(txs, 'expense');
      if (expenseCats.length > 0) {
        const top = expenseCats[0];
        out.push({
          icon: '📉',
          title: 'Kategori Pengeluaran Terbesar',
          text: `Pengeluaran terbesar berasal dari kategori "${top.category}" dengan total ${U.formatRupiah(top.total)}.`
        });
      }

      // 2. Kategori pemasukan terbesar
      const incomeCats = F.categoryBreakdown(txs, 'income');
      if (incomeCats.length > 0) {
        const top = incomeCats[0];
        out.push({
          icon: '📈',
          title: 'Sumber Pemasukan Utama',
          text: `Pemasukan terbesar berasal dari kategori "${top.category}" dengan total ${U.formatRupiah(top.total)}.`
        });
      }

      // 3. Perbandingan periode 7 hari vs 7 hari sebelumnya
      const cmp = F.comparePeriods(7);
      if (cmp.previous.income > 0 || cmp.current.income > 0) {
        const incChange = cmp.previous.income > 0
          ? ((cmp.current.income - cmp.previous.income) / cmp.previous.income) * 100
          : (cmp.current.income > 0 ? 100 : 0);
        const expChange = cmp.previous.expense > 0
          ? ((cmp.current.expense - cmp.previous.expense) / cmp.previous.expense) * 100
          : (cmp.current.expense > 0 ? 100 : 0);

        if (Math.abs(incChange) >= 1) {
          const arah = incChange > 0 ? 'naik' : 'turun';
          out.push({
            icon: incChange > 0 ? '🚀' : '⚠️',
            title: 'Perubahan Pemasukan (7 hari)',
            text: `Pemasukan ${arah} sekitar ${Math.abs(incChange).toFixed(0)}% dibandingkan 7 hari sebelumnya (${U.formatRupiah(cmp.current.income)} vs ${U.formatRupiah(cmp.previous.income)}).`
          });
        }
        if (Math.abs(expChange) >= 1) {
          const arah = expChange > 0 ? 'naik' : 'turun';
          const warn = expChange > 0;
          out.push({
            icon: warn ? '⚠️' : '✅',
            title: 'Perubahan Pengeluaran (7 hari)',
            text: `Pengeluaran ${arah} sekitar ${Math.abs(expChange).toFixed(0)}% dibandingkan 7 hari sebelumnya.` +
              (warn ? ' Perhatikan pengeluaran operasional karena mengalami peningkatan.' : '')
          });
        }
      }

      // 4. Hari dengan pemasukan tertinggi
      const byDate = {};
      txs.filter(t => t.type === 'income').forEach(t => {
        byDate[t.date] = (byDate[t.date] || 0) + (Number(t.amount) || 0);
      });
      const dates = Object.keys(byDate);
      if (dates.length > 0) {
        dates.sort((a, b) => byDate[b] - byDate[a]);
        const bestDate = dates[0];
        out.push({
          icon: '🏆',
          title: 'Hari Pemasukan Tertinggi',
          text: `Pemasukan tertinggi terjadi pada ${U.formatDateLong(bestDate)} dengan total ${U.formatRupiah(byDate[bestDate])}.`
        });
      }

      // 5. Rasio pengeluaran terhadap pemasukan
      const totalInc = F.totalIncome(txs);
      const totalExp = F.totalExpense(txs);
      if (totalInc > 0) {
        const ratio = (totalExp / totalInc) * 100;
        let text;
        if (ratio < 50) text = `Rasio pengeluaran terhadap pemasukan sekitar ${ratio.toFixed(0)}%. Keuangan usaha terlihat sehat.`;
        else if (ratio < 80) text = `Rasio pengeluaran terhadap pemasukan sekitar ${ratio.toFixed(0)}%. Perlu pemantauan agar tetap terkendali.`;
        else text = `Rasio pengeluaran terhadap pemasukan sekitar ${ratio.toFixed(0)}%. Pengeluaran cukup tinggi — pertimbangkan evaluasi biaya.`;
        out.push({ icon: '⚖️', title: 'Rasio Pengeluaran / Pemasukan', text: text });
      }

      // 6. Tren saldo 7 hari terakhir
      const trend = F.trendSeries(7);
      const lastBalance = trend.balance[trend.balance.length - 1];
      const firstBalance = trend.balance[0];
      if (trend.balance.length >= 2) {
        const delta = lastBalance - firstBalance;
        const arah = delta >= 0 ? 'meningkat' : 'menurun';
        out.push({
          icon: delta >= 0 ? '📊' : '📉',
          title: 'Tren Saldo 7 Hari',
          text: `Saldo kas ${arah} sebesar ${U.formatRupiah(Math.abs(delta))} selama 7 hari terakhir.`
        });
      }

      // 7. Transaksi paling besar
      if (txs.length > 0) {
        const biggest = txs.slice().sort((a, b) => (b.amount || 0) - (a.amount || 0))[0];
        out.push({
          icon: '💎',
          title: 'Transaksi Terbesar',
          text: `Transaksi terbesar Anda adalah "${biggest.name}" sebesar ${U.formatRupiah(biggest.amount)} pada ${U.formatDate(biggest.date)}.`
        });
      }

      return out;
    }
  };

  WL.Analysis = Analysis;
})();