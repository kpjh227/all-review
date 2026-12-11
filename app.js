/* ALL리뷰몽땅 — 상품 링크 목록
   상품 데이터는 products.json 에서 불러옵니다. */
(function () {
  'use strict';

  var listEl = document.getElementById('list');
  var chipsEl = document.getElementById('chips');
  var countEl = document.getElementById('count');
  var inputEl = document.getElementById('q');
  var clearEl = document.getElementById('clear');

  var products = [];
  var platform = '전체';
  var query = '';
  var loaded = false;
  var loadError = false;

  /* ---------- helpers ---------- */

  function compact(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, '');
  }

  function numKey(s) {
    var digits = String(s == null ? '' : s).replace(/[^0-9]/g, '');
    return digits.replace(/^0+(?=\d)/, '');
  }

  function safeUrl(u) {
    var s = String(u == null ? '' : u).trim();
    return /^https?:\/\//i.test(s) ? s : '';
  }

  function platformClass(p) {
    return ['알리익스프레스', '쿠팡', '네이버'].indexOf(p) >= 0 ? p : '기타';
  }

  function matches(p) {
    var q = query.trim();
    if (!q) return true;

    if (/^[0-9]+$/.test(q)) {
      if (numKey(p.id) === numKey(q)) return true;
    }

    var needle = compact(q);
    var haystack = compact(p.id + ' ' + p.name + ' ' + (p.memo || '') + ' ' + (p.platform || ''));
    return haystack.indexOf(needle) >= 0;
  }

  /* ---------- render ---------- */

  function renderChips() {
    var names = ['전체'];
    products.forEach(function (p) {
      var n = p.platform || '기타';
      if (names.indexOf(n) < 0) names.push(n);
    });

    chipsEl.innerHTML = '';
    names.forEach(function (name) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = name;
      b.setAttribute('aria-pressed', String(name === platform));
      b.addEventListener('click', function () {
        platform = name;
        renderChips();
        renderList();
      });
      chipsEl.appendChild(b);
    });
  }

  function thumbEl(src) {
    var thumb = document.createElement('span');
    thumb.className = 'thumb';

    var img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.width = 56;
    img.height = 56;
    img.referrerPolicy = 'no-referrer';
    /* 이미지를 못 불러오면 썸네일 자리를 아예 지워 번호 배지만 남긴다. */
    img.addEventListener('error', function () {
      if (thumb.parentNode) thumb.parentNode.removeChild(thumb);
    });

    thumb.appendChild(img);
    return thumb;
  }

  function cardEl(p) {
    var a = document.createElement('a');
    a.className = 'card';
    a.href = safeUrl(p.url);
    a.target = '_blank';
    a.rel = 'noopener noreferrer';

    var lead = document.createElement('div');
    lead.className = 'lead';

    var num = document.createElement('span');
    num.className = 'num';
    num.textContent = p.id;
    lead.appendChild(num);

    var thumbUrl = safeUrl(p.thumbnail);
    if (thumbUrl) {
      lead.appendChild(thumbEl(thumbUrl));
      a.className = 'card has-thumb';
    }

    a.appendChild(lead);

    var body = document.createElement('div');
    body.className = 'body';

    var name = document.createElement('p');
    name.className = 'name';
    name.textContent = p.name;
    body.appendChild(name);

    var meta = document.createElement('div');
    meta.className = 'meta';

    if (p.platform) {
      var pf = document.createElement('span');
      pf.className = 'pf';
      pf.dataset.p = platformClass(p.platform);
      pf.textContent = p.platform;
      meta.appendChild(pf);
    }

    if (p.memo) {
      var memo = document.createElement('p');
      memo.className = 'memo';
      memo.textContent = p.memo;
      meta.appendChild(memo);
    }

    var buy = document.createElement('span');
    buy.className = 'buy';
    buy.textContent = '구매하기';
    meta.appendChild(buy);

    body.appendChild(meta);
    a.appendChild(body);

    return a;
  }

  function emptyEl() {
    var box = document.createElement('div');
    box.className = 'empty';

    if (loadError) {
      var t = document.createElement('strong');
      t.textContent = '상품 목록을 불러오지 못했어요';
      box.appendChild(t);
      box.appendChild(document.createTextNode('잠시 후 다시 시도해 주세요.'));

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'retry';
      btn.textContent = '다시 불러오기';
      btn.addEventListener('click', function () {
        load();
      });
      box.appendChild(document.createElement('br'));
      box.appendChild(btn);
      return box;
    }

    var h = document.createElement('strong');
    h.textContent = '검색 결과가 없어요';
    box.appendChild(h);
    box.appendChild(document.createTextNode('번호나 상품명을 다시 확인해 주세요.'));

    var hint = document.createElement('span');
    hint.className = 'hint';
    hint.textContent = '예: 44, 옷걸이';
    box.appendChild(hint);

    return box;
  }

  function renderList() {
    if (!loaded && !loadError) return;

    listEl.innerHTML = '';

    if (loadError) {
      countEl.textContent = '';
      listEl.appendChild(emptyEl());
      return;
    }

    var shown = products.filter(function (p) {
      if (platform !== '전체' && (p.platform || '기타') !== platform) return false;
      return matches(p);
    });

    countEl.textContent = query.trim()
      ? '검색 결과 ' + shown.length + '개'
      : '전체 ' + shown.length + '개 상품';

    if (!shown.length) {
      listEl.appendChild(emptyEl());
      return;
    }

    shown.forEach(function (p) {
      listEl.appendChild(cardEl(p));
    });
  }

  /* ---------- load ---------- */

  function load() {
    loadError = false;
    listEl.innerHTML = '';
    countEl.textContent = '목록을 불러오는 중…';

    fetch('products.json', { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        var rows = Array.isArray(data) ? data : (data && data.products) || [];
        products = rows
          .filter(function (p) { return p && p.name; })
          .map(function (p, i) {
            return {
              id: String(p.id || (i + 1 < 10 ? '0' : '') + (i + 1)).trim(),
              name: String(p.name),
              platform: p.platform ? String(p.platform) : '',
              memo: p.memo ? String(p.memo) : '',
              url: p.url ? String(p.url) : '',
              thumbnail: p.thumbnail ? String(p.thumbnail) : ''
            };
          });
        loaded = true;
        renderChips();
        renderList();
      })
      .catch(function () {
        loaded = false;
        loadError = true;
        renderList();
      });
  }

  /* ---------- search box ---------- */

  function syncClear() {
    clearEl.hidden = inputEl.value.length === 0;
  }

  inputEl.addEventListener('input', function () {
    query = inputEl.value;
    syncClear();
    renderList();
  });

  inputEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      inputEl.blur();
    }
  });

  clearEl.addEventListener('click', function () {
    inputEl.value = '';
    query = '';
    syncClear();
    renderList();
    inputEl.focus();
  });

  load();
})();
