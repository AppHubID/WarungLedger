/* =========================================================
   WarungLedger — finance.js
   Perhitungan keuangan dari transaksi
   ========================================================= */
(function() {
  const U = WL.Utils;
  const S = WL.Storage;

  const Finance = {
    all() { return S.getTransactions(); },

    totalIncome(txs) {
      return (txs || this.all()).filter(t => t.type === 'income')
        .reduce((s, t) => s + (Number(t.amount) || 0), 0);
    },
    totalExpense(txs) {
      return (txs || this.all()).filter(t => t.type === 'expense')
        .reduce((s, t) => s + (Number(t.amount) || 0), 0);
    },
    balance(txs) {
      const arr = txs || this.all();
      return this.totalIncome(arr) - this.totalExpense(arr);
    },

    todayIncome() {
      const today = U.today();
      return this.all().filter(t => t.type === 'income' && t.date === today)
        .reduce((s, t) => s + (Number(t.amount) || 0), 0);
    },
    todayExpense() {
      const today = U.today();
      return this.all().filter(t => t.type === 'expense' && t.date === today)
        .reduce((s, t) => s + (Number(t.amount) || 0), 0);
    },
    todayCount() {
      const today = U.today();
      return this.all().filter(t => t.date === today).length;
    },
    totalCount() { return this.all().length; },

    countByType(type) {
      return this.all().filter(t => t.type === type).length;
    },

    inRange(from, to) {
      return this.all().filter(t => t.date >= from && t.date <= to);
    },

    byDate(dateStr) {
      return this.all().filter(t => t.date === dateStr);
    },

    categoryBreakdown(txs, type) {
      const arr = (txs || this.all()).filter(t => t.type === type);
      const map = {};
      arr.forEach(t => {
        const c = t.category || 'Lainnya';
        map[c] = (map[c] || 0) + (Number(t.amount) || 0);
      });
      return Object.keys(map)
        .map(k => ({ category: k, total: map[k] }))
        .sort((a, b) => b.total - a.total);
    },

    dailySummary(dateStr) {
      const txs = this.byDate(dateStr);
      return {
        date: dateStr,
        income: this.totalIncome(txs),
        expense: this.totalExpense(txs),
        count: txs.length,
        balance: this.balance(txs)
      };
    },

    monthlySummary(year, month) {
      // month: 1-12
      const prefix = `${year}-${String(month).padStart(2, '0')}`;
      const txs = this.all().filter(t => t.date && t.date.startsWith(prefix));
      return {
        prefix,
        income: this.totalIncome(txs),
        expense: this.totalExpense(txs),
        count: txs.length,
        balance: this.balance(txs)
      };
    },

    lastNDays(n, endDate) {
      const end = endDate || U.today();
      const days = [];
      for (let i = n - 1; i >= 0; i--) {
        days.push(U.addDays(end, -i));
      }
      return days.map(d => this.dailySummary(d));
    },

    /* Saldo berjalan per transaksi (untuk riwayat) */
    runningBalance() {
      const txs = this.all().slice().sort((a, b) => {
        if (a.date === b.date) return (a.createdAt || 0) - (b.createdAt || 0);
        return a.date < b.date ? -1 : 1;
      });
      let bal = 0;
      return txs.map(t => {
        const amt = Number(t.amount) || 0;
        bal += (t.type === 'income' ? amt : -amt);
        return {
          id: t.id,
          date: t.date,
          name: t.name,
          type: t.type,
          amount: amt,
          balanceAfter: bal
        };
      });
    },

    /* Tren pemasukan vs pengeluaran untuk Chart */
    trendSeries(days) {
      const series = this.lastNDays(days);
      return {
        labels: series.map(s => {
          const d = U.strToDate(s.date);
          return d.getDate() + '/' + (d.getMonth() + 1);
        }),
        income: series.map(s => s.income),
        expense: series.map(s => s.expense),
        balance: series.map(s => s.balance)
      };
    },

    /* Perbandingan periode: N hari terakhir vs N hari sebelumnya */
    comparePeriods(n) {
      const today = U.today();
      const end1 = today;
      const start1 = U.addDays(today, -(n - 1));
      const end2 = U.addDays(today, -n);
      const start2 = U.addDays(today, -(2 * n - 1));
      const p1 = this.inRange(start1, end1);
      const p2 = this.inRange(start2, end2);
      return {
        current: {
          income: this.totalIncome(p1),
          expense: this.totalExpense(p1),
          count: p1.length
        },
        previous: {
          income: this.totalIncome(p2),
          expense: this.totalExpense(p2),
          count: p2.length
        }
      };
    },

    /* Filter + sort untuk daftar transaksi */
    filterTransactions(opts) {
      opts = opts || {};
      let list = this.all().slice();
      if (opts.search) {
        const q = opts.search.toLowerCase();
        list = list.filter(t =>
          (t.name || '').toLowerCase().includes(q) ||
          (t.category || '').toLowerCase().includes(q) ||
          (t.note || '').toLowerCase().includes(q)
        );
      }
      if (opts.type && opts.type !== 'all') {
        list = list.filter(t => t.type === opts.type);
      }
      if (opts.category && opts.category !== 'all') {
        list = list.filter(t => t.category === opts.category);
      }
      if (opts.from) list = list.filter(t => t.date >= opts.from);
      if (opts.to) list = list.filter(t => t.date <= opts.to);

      const sort = opts.sort || 'date-desc';
      list.sort((a, b) => {
        if (sort === 'date-desc') {
          if (a.date === b.date) return (b.createdAt || 0) - (a.createdAt || 0);
          return a.date < b.date ? 1 : -1;
        }
        if (sort === 'date-asc') {
          if (a.date === b.date) return (a.createdAt || 0) - (b.createdAt || 0);
          return a.date < b.date ? -1 : 1;
        }
        if (sort === 'amount-desc') return (b.amount || 0) - (a.amount || 0);
        if (sort === 'amount-asc') return (a.amount || 0) - (b.amount || 0);
        return 0;
      });
      return list;
    }
  };

  WL.Finance = Finance;
})();