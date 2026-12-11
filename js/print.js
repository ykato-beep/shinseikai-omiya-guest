/* テーブルリーダー用シート。定例会の日程で絞ったゲストを、A4 縦に1枚3名で並べる。
 * 各区画：ゲスト情報、事前ヒアリングのまとめ、会議で入力した対応メモと「つなぐ参加者」（チェック欄つき）、手書き欄。
 * URL: print.html#k=<管理用トークン>&m=2026/12/14 （m を省くと日程を問わず全員） */
(function () {
  var API = window.HEARING_API;
  var PER_PAGE = 3;
  var $ = function (id) { return document.getElementById(id); };
  var hash = location.hash || '';
  var token = (/[#&]k=([A-Za-z0-9_-]{32,200})/.exec(hash) || [])[1] || '';
  var want = decodeURIComponent((/[#&]m=([0-9%/F-]{8,14})/i.exec(hash) || [])[1] || '').replace(/-/g, '/');
  var seq = 0;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function post(body) {
    if (!API) return Promise.resolve({ ok: false, message: '接続先が設定されていません。' });
    body.token = token;
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .catch(function () { return { ok: false, code: 'NETWORK', message: '通信できませんでした。電波の状態を確認して、再読み込みしてください。' }; });
  }
  function dayOf(d) { var m = /^(\d{4})[/](\d{2})[/](\d{2})$/.exec(String(d || '')); return m ? '日月火水木金土'.charAt(new Date(+m[1], +m[2] - 1, +m[3]).getDay()) : ''; }
  function longDate(d) { var m = /^(\d{4})[/](\d{2})[/](\d{2})$/.exec(String(d || '')); return m ? +m[1] + '年' + +m[2] + '月' + +m[3] + '日（' + dayOf(d) + '）' : String(d || ''); }
  function shortDate(d) { var m = /^(\d{4})[/](\d{2})[/](\d{2})$/.exec(String(d || '')); return m ? +m[2] + '/' + +m[3] + '（' + dayOf(d) + '）' : String(d || ''); }
  function msg(text) { var m = $('msg'); m.textContent = text || ''; m.hidden = !text; }

  /* ---------- 1名分の区画 ---------- */
  function item(label, values, note) {
    var row = el('div', 'it');
    row.appendChild(el('b', '', label));
    var v = el('div', 'v');
    var hasV = values && values.length;
    if (hasV) v.appendChild(el('span', 'ans', values.join(' / ')));
    if (note) v.appendChild(el('span', 'nt', note));
    if (!hasV && !note) v.appendChild(el('span', 'none', '—'));
    row.appendChild(v);
    return row;
  }
  function guestBlock(no, it) {
    var d = it.detail, a = d.answers, memo = it.memo;
    var g = el('section', 'g');
    var head = el('div', 'g-head');
    head.appendChild(el('span', 'g-no', String(no)));
    var nm = el('div', 'g-name', d.guest);
    nm.appendChild(el('small', '', '様'));
    head.appendChild(nm);
    var meta = el('div', 'g-meta');
    var l1 = el('div'); l1.appendChild(document.createTextNode('ご紹介：')); l1.appendChild(el('b', '', d.introducer + ' 様'));
    if (d.meeting) { l1.appendChild(document.createTextNode('　定例会：')); l1.appendChild(el('b', '', shortDate(d.meeting))); }
    meta.appendChild(l1);
    if (d.link) { var l2 = el('div', 'hp'); l2.appendChild(document.createTextNode('HP・SNS：')); l2.appendChild(el('b', '', d.link.replace(/\s+/g, ' '))); meta.appendChild(l2); }
    head.appendChild(meta);
    g.appendChild(head);

    var body = el('div', 'g-body');
    var left = el('div', 'col');
    left.appendChild(el('h3', '', '事前ヒアリング（紹介者の回答）'));
    left.appendChild(item('お仕事', [], a[0].note));
    var rel = a[1].parts[0].values.concat(a[1].parts[1].values.length ? ['（付き合い：' + a[1].parts[1].values[0] + '）'] : []);
    left.appendChild(item('ご関係', [rel.join(' ')].filter(Boolean), a[1].note));
    left.appendChild(item('仕事の希望', a[2].parts[0].values, a[2].note));
    left.appendChild(item('ご興味', a[3].parts[0].values, a[3].note));
    left.appendChild(item('会いたい方', a[4].parts[0].values, a[4].note));
    left.appendChild(item('お迎え方', a[5].parts[0].values, a[5].note));
    body.appendChild(left);

    var right = el('div', 'col');
    right.appendChild(el('h3', '', '対応・戦略メモ（会議で入力）'));
    (it.memoFields || []).forEach(function (f) {
      var m = el('div', 'mf');
      m.appendChild(el('b', '', f.label));
      m.appendChild(el('p', '', memo && memo.values ? (memo.values[f.key] || '') : ''));
      right.appendChild(m);
    });
    var pb = el('div', 'mf');
    pb.appendChild(el('b', '', 'つなぐ参加者（番号 氏名 所属エリア）　□＝つないだらチェック'));
    var pks = el('div', 'pks');
    var picks = memo && memo.picks ? memo.picks : [];
    if (picks.length) picks.forEach(function (t) { var p = el('span', 'pk'); p.appendChild(el('i')); p.appendChild(el('span', '', t)); pks.appendChild(p); });
    else pks.appendChild(el('span', 'none', '（選択なし）'));
    pb.appendChild(pks);
    right.appendChild(pb);
    body.appendChild(right);
    g.appendChild(body);

    var hw = el('div', 'g-hw');
    hw.appendChild(el('span', '', 'テーブルでのメモ（手書き）'));
    g.appendChild(hw);
    return g;
  }
  function blankBlock() {
    var g = el('section', 'g blank');
    var head = el('div', 'g-head');
    head.appendChild(el('span', 'g-no', '＋'));
    head.appendChild(el('div', 'g-name', ''));
    head.appendChild(el('div', 'g-meta', '予備（飛び入りのゲスト様・追加のメモ用）'));
    g.appendChild(head);
    g.appendChild(el('div', 'g-body'));
    var hw = el('div', 'g-hw');
    hw.appendChild(el('span', '', 'ご氏名・お仕事・つなぐ相手など（手書き）'));
    g.appendChild(hw);
    return g;
  }

  /* 内容が長い区画は、枠に収まるまで文字を小さくする。それでも収まらなければ手書き欄を低くし、最後に印を出す。
   * 内容が少ない区画は、余った高さがそのまま手書き欄になる */
  function fit() {
    Array.prototype.forEach.call(document.querySelectorAll('.g:not(.blank)'), function (g) {
      var body = g.querySelector('.g-body');
      g.classList.remove('tight', 'clamp', 'squeeze', 'cut');
      var fs = 7.8;
      var set = function () { body.style.setProperty('--fs', fs.toFixed(1) + 'pt'); };
      var over = function () { return g.scrollHeight > g.clientHeight + 0.6; };
      var shrink = function (min) { while (over() && fs > min) { fs -= 0.2; set(); } };
      set();
      shrink(6.6);                                          /* 1. 文字を少し小さく */
      if (over()) { g.classList.add('tight'); shrink(6.2); } /* 2. 手書き欄を低くする */
      if (over()) { g.classList.add('clamp'); fs = Math.max(fs, 6.4); set(); shrink(5.8); } /* 3. 長い記載を省略する */
      if (over()) { g.classList.add('squeeze'); shrink(5.6); } /* 4. 余白を詰める */
      if (over()) g.classList.add('cut');                   /* 5. それでも収まらない印 */
    });
  }

  /* ---------- ページの組み立て ---------- */
  function render(r) {
    var pages = $('pages');
    pages.textContent = '';
    var items = r.items.map(function (x) { x.memoFields = r.memoFields; return x; });
    var sheets = Math.max(1, Math.ceil(items.length / PER_PAGE));
    var label = r.meeting ? longDate(r.meeting) + ' の定例会' : '日程を問わない全員';
    for (var p = 0; p < sheets; p++) {
      var page = el('div', 'page');
      for (var k = 0; k < PER_PAGE; k++) {
        var i = p * PER_PAGE + k;
        page.appendChild(i < items.length ? guestBlock(i + 1, items[i]) : blankBlock());
      }
      var foot = el('div', 'page-foot');
      foot.appendChild(el('span', '', '真誓会 大宮エリア　' + label + '　テーブルリーダー用シート'));
      foot.appendChild(el('span', '', (p + 1) + ' / ' + sheets));
      page.appendChild(foot);
      pages.appendChild(page);
    }
    $('info').textContent = items.length + ' 名 → ' + sheets + ' 枚' + (r.total > items.length ? '（上限のため先頭 ' + items.length + ' 名のみ）' : '');
    $('printBtn').disabled = !items.length;
    msg(items.length ? '' : '対象のゲスト様がいません。定例会の日程を選び直してください。');
    fit();
    window.__sheetReady = true;
  }
  function dates(r) {
    var sel = $('meeting');
    sel.textContent = '';
    var all = el('option', '', '日程を問わない（全員）'); all.value = ''; sel.appendChild(all);
    var list = r.meetings.slice();
    if (r.meeting && list.indexOf(r.meeting) < 0) list.unshift(r.meeting);
    list.forEach(function (d) { var o = el('option', '', longDate(d)); o.value = d; sel.appendChild(o); });
    sel.value = r.meeting || '';
  }
  function load(meeting) {
    var my = ++seq;
    msg('');
    post({ action: 'adminSheet', meeting: meeting }).then(function (r) {
      if (my !== seq) return;
      if (!r.ok) { $('bar').hidden = true; msg(r.code === 'AUTH' ? 'このページは管理用の専用URLからのみご利用いただけます。' : (r.message || '読み込めませんでした。')); return; }
      $('bar').hidden = false; $('tip').hidden = false;
      dates(r);
      render(r);
      try { history.replaceState(null, '', '#k=' + token + (r.meeting ? '&m=' + r.meeting : '')); } catch (e) { /* 何もしない */ }
    });
  }

  if (!token) { msg('このページは管理用の専用URLからのみご利用いただけます。'); return; }
  $('meeting').addEventListener('change', function () { load($('meeting').value); });
  $('printBtn').addEventListener('click', function () { fit(); window.print(); });
  window.addEventListener('beforeprint', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (window.__sheetReady) fit(); });
  load(want);
})();
