/* 로봇 글 지도: _data/robot_map.yml 을 SVG로 그린다. */
(function () {
  var data = window.ROBOT_MAP, svg = document.getElementById('rmap'), info = document.getElementById('rmap-info');
  var CW = 136, RH = 60, NW = 120, NH = 36, TOP = 34, GAP = 30;
  var NS = 'http://www.w3.org/2000/svg', hint = info.textContent;

  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function rowY(r) { return TOP + r * RH + (r >= 5 ? GAP : 0); }

  // col,row 가 없는 노드는 묶음 안의 첫 빈 칸에 놓는다
  var used = {}, byId = {};
  data.nodes.forEach(function (n) { if (n.col != null) used[n.col + ',' + n.row] = true; });
  data.nodes.forEach(function (n) {
    byId[n.id] = n;
    if (n.col != null) return;
    var g = data.groups.filter(function (x) { return x.id === n.group; })[0];
    for (var r = g.rows[0]; r <= g.rows[1] + 3; r++)
      for (var c = g.cols[0]; c <= g.cols[1]; c++)
        if (n.col == null && !used[c + ',' + r]) { n.col = c; n.row = r; used[c + ',' + r] = true; }
  });
  data.study.forEach(function (id, i) { byId[id].no = i + 1; }); // 공부 순서 번호
  data.nodes.forEach(function (n) { n.x = n.col * CW + CW / 2; n.y = rowY(n.row) + RH / 2; });

  var maxCol = Math.max.apply(null, data.nodes.map(function (n) { return n.col; }));
  var maxRow = Math.max.apply(null, data.nodes.map(function (n) { return n.row; }));
  svg.setAttribute('viewBox', '0 0 ' + (maxCol + 1) * CW + ' ' + (rowY(maxRow) + RH + 4));

  data.groups.forEach(function (g) {
    var x = g.cols[0] * CW + 4, y = rowY(g.rows[0]) - 28;
    el('rect', { x: x, y: y, width: (g.cols[1] - g.cols[0] + 1) * CW - 8, height: (g.rows[1] - g.rows[0] + 1) * RH + 30, 'class': 'grp' }, svg);
    el('text', { x: x + 10 + (g.title_dx || 0), y: y + 19, 'class': 'grp__title' }, svg, g.title);
  });

  function border(a, b) { // a 중심에서 b 방향으로 사각형 테두리까지
    var dx = b.x - a.x, dy = b.y - a.y;
    var t = Math.min(dx ? (NW / 2) / Math.abs(dx) : 1e9, dy ? (NH / 2) / Math.abs(dy) : 1e9);
    return [a.x + dx * t, a.y + dy * t];
  }

  var edgeLayer = el('g', {}, svg), nodeLayer = el('g', {}, svg), edges = [], pinned = null;
  var tip = document.createElement('div');
  tip.className = 'rmap__tip'; tip.hidden = true; document.body.appendChild(tip);

  data.edges.forEach(function (d) {
    var a = byId[d.from], b = byId[d.to], p = border(a, b), q = border(b, a);
    var sentence = d.type + ': ' + d.text;
    var g = el('g', { 'class': 'edge ' + (a.kind === 'code' || b.kind === 'code' ? 'edge--code' : 'edge--concept'),
      tabindex: 0, role: 'button', 'aria-label': a.label + '에서 ' + b.label + '. ' + sentence }, edgeLayer);
    var c = { x1: p[0], y1: p[1], x2: q[0], y2: q[1] };
    el('line', Object.assign({ 'class': 'edge__line' }, c), g);
    el('line', Object.assign({ 'class': 'edge__hit' }, c), g);
    var item = { d: d, g: g, text: a.label + ' → ' + b.label + ' · ' + sentence };
    edges.push(item);
    g.addEventListener('mouseenter', function () { showEdge(item); });
    g.addEventListener('mousemove', function (ev) {
      tip.textContent = sentence; tip.hidden = false;
      tip.style.left = Math.min(ev.pageX + 12, document.documentElement.clientWidth - tip.offsetWidth - 8) + 'px';
      tip.style.top = (ev.pageY + 16) + 'px';
    });
    g.addEventListener('mouseleave', function () { tip.hidden = true; restore(); });
    g.addEventListener('focus', function () { showEdge(item); });
    g.addEventListener('blur', restore);
    g.addEventListener('click', function (ev) { ev.stopPropagation(); pinned = function () { showEdge(item); }; pinned(); });
    g.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pinned = function () { showEdge(item); }; pinned(); }
    });
  });

  function mark(ids, list) {
    svg.classList.add('is-focus');
    edges.forEach(function (e) { e.g.classList.toggle('on', list.indexOf(e) >= 0); });
    data.nodes.forEach(function (n) { n.el.classList.toggle('on', ids.indexOf(n.id) >= 0); });
  }
  function showEdge(item) { mark([item.d.from, item.d.to], [item]); info.textContent = item.text; }
  function full(n) { return n.label + (n.file ? ' (' + n.file + ')' : ''); } // 한글 이름이면 실제 파일 이름도 함께
  function status(n) {
    if (n.note) return n.label + ' (★1): ' + n.note;
    if (n.status === 'planned') return n.label + ': 아직 구현 전이라 글이 없습니다.';
    var next = n.no && byId[data.study[n.no]];
    return (n.no ? n.no + '번 ' : '') + full(n) + (n.url ? '' : ': 글 작성 전입니다.') + (next ? ' · 다음은 ' + (n.no + 1) + '번 ' + next.label : '');
  }
  function showNode(n) {
    var list = edges.filter(function (e) { return e.d.from === n.id || e.d.to === n.id; });
    var ids = [n.id];
    list.forEach(function (e) { ids.push(e.d.from, e.d.to); });
    mark(ids, list);
    info.textContent = status(n);
    if (n.url) {
      var link = document.createElement('a');
      link.href = window.BASEURL + n.url; link.textContent = ' 글 열기 →';
      info.appendChild(link);
    }
  }
  function restore() {
    if (pinned) return pinned();
    svg.classList.remove('is-focus'); info.textContent = hint;
  }

  data.nodes.forEach(function (n) {
    var attrs = { 'class': 'node node--' + n.kind + ' node--' + n.status };
    if (n.url) attrs.href = window.BASEURL + n.url; else { attrs.tabindex = 0; attrs.role = 'button'; }
    if (n.no) attrs['aria-label'] = n.no + '번 ' + full(n) + ', 중요도 ' + n.star;
    var g = el(n.url ? 'a' : 'g', attrs, nodeLayer);
    n.el = g;
    el('rect', { x: n.x - NW / 2, y: n.y - NH / 2, width: NW, height: NH, rx: n.kind === 'concept' ? 18 : 0 }, g);
    var label = el('text', { x: n.x, y: n.y - 2, 'class': 'node__label' }, g, n.label);
    el('text', { x: n.x, y: n.y + 12, 'class': 'node__star' }, g,
      n.star ? '★★★★★'.slice(0, n.star) : (n.status === 'planned' ? '예정' : '★ 미정'));
    nodeLayer.appendChild(g);
    var len = label.getComputedTextLength();
    if (len > NW - 10) { label.setAttribute('textLength', NW - 10); label.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
    if (n.no) { // 오른쪽 위 공부 순서 번호
      el('circle', { cx: n.x + NW / 2 - 2, cy: n.y - NH / 2 - 3, r: 9, 'class': 'no' }, g);
      el('text', { x: n.x + NW / 2 - 2, y: n.y - NH / 2 + 1, 'class': 'no__text' }, g, String(n.no));
    }
    if (data.start.indexOf(n.id) >= 0) { // 왼쪽 아래 시작 표시
      el('rect', { x: n.x - 60, y: n.y + NH / 2 - 3, width: 56, height: 14, 'class': 'start' }, g);
      el('text', { x: n.x - 32, y: n.y + NH / 2 + 8, 'class': 'start__text' }, g, '여기서 시작');
    }
    g.addEventListener('mouseenter', function () { showNode(n); });
    g.addEventListener('mouseleave', restore);
    g.addEventListener('focus', function () { showNode(n); });
    var touched = false, wasPinned = false;
    g.addEventListener('pointerdown', function (ev) { touched = ev.pointerType === 'touch'; wasPinned = g.classList.contains('pinned'); });
    g.addEventListener('click', function (ev) {
      ev.stopPropagation();
      // 터치에서는 첫 탭이 선택, 두 번째 탭이 이동
      if (n.url && !(touched && !wasPinned)) return;
      ev.preventDefault();
      data.nodes.forEach(function (m) { m.el.classList.remove('pinned'); });
      g.classList.add('pinned');
      pinned = function () { showNode(n); }; pinned();
    });
    g.addEventListener('keydown', function (ev) {
      if (!n.url && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); pinned = function () { showNode(n); }; pinned(); }
    });
  });

  // 왼쪽 번호 목록: 번호에 올리면 그 블록 하나만 또렷하게 보인다
  var nav = document.getElementById('rmap-nav'), box = svg.parentNode, navOn = null;
  function focusOne(n) {
    showNode(n); mark([n.id], []);
    if (box.scrollWidth > box.clientWidth) {
      var r = n.el.getBoundingClientRect(), b = box.getBoundingClientRect();
      box.scrollTo({ left: box.scrollLeft + r.left - b.left - (b.width - r.width) / 2 });
    }
  }
  data.groups.forEach(function (gr) {
    var list = data.study.filter(function (id) { return byId[id].group === gr.id; });
    if (!list.length) return;
    var row = document.createElement('div'), head = document.createElement('b');
    head.textContent = gr.title.charAt(0); head.title = gr.title; row.appendChild(head); nav.appendChild(row);
    list.forEach(function (id) {
      var n = byId[id], a = document.createElement('a'), touch = false;
      a.href = window.BASEURL + n.url; a.textContent = n.no; a.setAttribute('aria-label', n.no + '번 ' + full(n));
      row.appendChild(a);
      function show() {
        focusOne(n);
        var r = a.getBoundingClientRect(), side = getComputedStyle(nav.parentNode).display === 'flex';
        tip.textContent = n.no + '. ' + full(n); tip.hidden = false;
        tip.style.left = Math.min((side ? nav.getBoundingClientRect().right : r.left) + window.pageXOffset + 2, document.documentElement.clientWidth - tip.offsetWidth - 8) + 'px';
        tip.style.top = (side ? r.top + window.pageYOffset - 6 : r.top + window.pageYOffset - tip.offsetHeight - 4) + 'px';
        var k = tip.getBoundingClientRect(), q = n.el.getBoundingClientRect(); // 이름표가 그 블록을 가리면 오른쪽으로 비킨다
        if (side && k.right > q.left && k.left < q.right && k.bottom > q.top && k.top < q.bottom) tip.style.left = (q.right + window.pageXOffset + 6) + 'px';
      }
      function hide() { tip.hidden = true; restore(); }
      a.addEventListener('mouseenter', show); a.addEventListener('mouseleave', hide);
      a.addEventListener('focus', show); a.addEventListener('blur', hide);
      a.addEventListener('pointerdown', function (ev) { touch = ev.pointerType === 'touch'; });
      a.addEventListener('click', function (ev) { // 터치에서는 첫 탭이 선택, 두 번째 탭이 이동
        if (!touch || navOn === n.id) return;
        ev.preventDefault(); clear(); navOn = n.id;
        pinned = function () { focusOne(n); }; show();
      });
    });
  });

  function clear() { navOn = null; pinned = null; tip.hidden = true; data.nodes.forEach(function (n) { n.el.classList.remove('pinned'); }); restore(); }
  svg.addEventListener('click', clear);
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') clear(); });
})();
