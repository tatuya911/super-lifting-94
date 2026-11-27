/*
 * SUPER LIFTING '94 - ranking.js
 * localStorage に TOP10 を保存する。ストレージが使えない環境ではメモリ上で動作する。
 */
(function () {
  'use strict';
  const SL = window.SL;
  const C = SL.C;

  let mem = null;

  function read(k) {
    try {
      return window.localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  }
  function write(k, v) {
    try {
      window.localStorage.setItem(k, v);
    } catch (e) {
      /* 保存不可（プライベートモード等）でもゲームは続行 */
    }
  }
  function defaults() {
    return SL.CPU_RANKING.map((e) => ({ name: e.name, score: e.score, lifts: e.lifts, cpu: true }));
  }
  function valid(d) {
    return (
      Array.isArray(d) &&
      d.length > 0 &&
      d.every((e) => e && typeof e.name === 'string' && Number.isFinite(e.score))
    );
  }
  function persist() {
    write(C.STORAGE_KEY, JSON.stringify(mem));
  }

  const R = (SL.ranking = {
    list() {
      if (!mem) {
        let d = null;
        try {
          d = JSON.parse(read(C.STORAGE_KEY));
        } catch (e) {
          d = null;
        }
        if (valid(d)) {
          mem = d.sort((a, b) => b.score - a.score).slice(0, 10);
        } else {
          mem = defaults();
          persist();
        }
      }
      return mem;
    },
    top() {
      return R.list()[0] || { score: 0 };
    },
    isRankIn(score) {
      const l = R.list();
      return score > 0 && (l.length < 10 || score > l[l.length - 1].score);
    },
    rankFor(score) {
      return R.list().filter((e) => e.score >= score).length + 1;
    },
    /** エントリを追加し、TOP10内での順位インデックス（圏外なら -1）を返す */
    insert(entry) {
      const l = R.list().slice();
      l.push(entry);
      l.sort((a, b) => b.score - a.score); // 安定ソート：同点は既存が上位
      mem = l.slice(0, 10);
      persist();
      return mem.indexOf(entry);
    },
    reset() {
      mem = defaults();
      persist();
    },
    getLastName() {
      const n = read(C.NAME_KEY);
      return n && n.length === 3 ? n : 'AAA';
    },
    setLastName(n) {
      write(C.NAME_KEY, n);
    },
  });
})();
