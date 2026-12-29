// The page editor's live preview (web/src/pages/site/Editor.tsx): a click on the page selects the element in the editor,
// a double click on a text edits it in place. Talks to the editor with postMessage only; the preview frame is sandboxed.
(function () {
  if (window.parent === window) return;
  var css = document.createElement('style');
  css.textContent =
    '[data-eid]{cursor:pointer}' +
    '.pk-hover{outline:2px dashed #f97316!important;outline-offset:-2px}' +
    '.pk-sel{outline:2px solid #f97316!important;outline-offset:-2px}' +
    '.pk-moving{opacity:.35}' +
    '#pk-plus{all:unset;position:absolute;z-index:2147483646;display:none;width:26px;height:26px;border-radius:50%;background:#2563eb;color:#fff;font:700 18px/26px system-ui,sans-serif;text-align:center;cursor:pointer;box-shadow:0 4px 12px -2px rgba(37,99,235,.6)}' +
    '#pk-plus:hover{transform:scale(1.12)}' +
    '.pk-empty{cursor:pointer}' +
    '.pk-empty{min-height:64px;border:2px dashed #cbd5e1;border-radius:10px;display:grid;place-items:center;color:#94a3b8;font:600 22px/1 system-ui,sans-serif}' +
    '[contenteditable="true"]{outline:2px solid #16a34a!important;outline-offset:2px;cursor:text!important;background:rgba(22,163,74,.06)}' +
    '#pk-bar{position:absolute;z-index:2147483646;display:none;gap:2px;background:#f97316;border-radius:8px;padding:3px;box-shadow:0 6px 18px -6px rgba(0,0,0,.45);direction:ltr}' +
    '#pk-bar button{all:unset;cursor:pointer;color:#fff;font:600 13px/1 system-ui,sans-serif;width:28px;height:26px;display:grid;place-items:center;border-radius:6px}' +
    '#pk-bar button:hover,#pk-bar button:focus-visible{background:rgba(0,0,0,.22)}' +
    '#pk-line{position:absolute;z-index:2147483647;height:4px;background:#2563eb;border-radius:4px;pointer-events:none;display:none;box-shadow:0 0 0 3px rgba(37,99,235,.25)}' +
    '#pk-line span{position:absolute;top:-24px;inset-inline-start:0;background:#2563eb;color:#fff;font:600 12px/1 system-ui,sans-serif;padding:5px 8px;border-radius:6px;white-space:nowrap}';
  document.head.appendChild(css);

  var hover = null;
  var editing = null;
  var before = '';
  var INLINE = /^(B|STRONG|EM|I|BR|SPAN|SMALL|S|DEL|U|MARK)$/;

  function owner(el) {
    return el && el.closest ? el.closest('[data-eid]') : null;
  }
  function send(msg) {
    msg.pghl = msg.pghl || 'pick';
    window.parent.postMessage(msg, '*');
  }
  // Only plain text (with bold or italics at most) is edited in place; everything else stays in the fields.
  function editable(t) {
    var el = t && t.nodeType === 1 ? t : t && t.parentElement;
    if (!el || el.closest('form,input,select,textarea,iframe,svg,video')) return null;
    while (INLINE.test(el.tagName) && el.parentElement && !el.hasAttribute('data-eid')) el = el.parentElement;
    for (var i = 0; i < el.children.length; i++) if (!INLINE.test(el.children[i].tagName)) return null;
    return (el.innerText || '').trim() ? el : null;
  }
  function finish(save) {
    if (!editing) return;
    var el = editing;
    editing = null;
    el.removeAttribute('contenteditable');
    var now = (el.innerText || '').replace(/\u00a0/g, ' ').trim();
    if (!save) {
      el.innerText = before;
      return;
    }
    var o = owner(el);
    if (o && now !== before.trim()) send({ pghl: 'text', id: o.getAttribute('data-eid'), old: before.trim(), text: now });
  }

  // A + under the element under the mouse: adds a new element right after it (the editor opens its element picker).
  var plus = document.createElement('button');
  plus.id = 'pk-plus';
  plus.type = 'button';
  plus.textContent = '+';
  var plusFor = null;
  function showPlus(o) {
    if (!o || editing || o.tagName === 'SECTION' || o.classList.contains('col')) {
      if (!o || !plus.matches(':hover')) plus.style.display = 'none';
      return;
    }
    plusFor = o;
    var r = o.getBoundingClientRect();
    plus.style.display = 'block';
    plus.style.top = window.scrollY + r.bottom - 13 + 'px';
    plus.style.left = window.scrollX + r.left + r.width / 2 - 13 + 'px';
  }
  plus.addEventListener(
    'click',
    function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (plusFor) send({ pghl: 'addat', id: plusFor.getAttribute('data-eid'), where: 'after' });
    },
    true,
  );
  document.addEventListener(
    'mouseover',
    function (e) {
      if (e.target === plus) return;
      var o = owner(e.target);
      if (hover && hover !== o) hover.classList.remove('pk-hover');
      hover = o;
      if (o) o.classList.add('pk-hover');
      showPlus(o);
    },
    true,
  );
  document.addEventListener(
    'click',
    function (e) {
      if (bar.contains(e.target) || e.target === plus) return;
      if (editing && editing.contains(e.target)) return;
      // the + in an empty column adds the first element there
      var emp = e.target.closest && e.target.closest('.pk-empty');
      if (emp && !editing) {
        e.preventDefault();
        e.stopPropagation();
        var c = owner(emp);
        if (c) send({ pghl: 'addat', id: c.getAttribute('data-eid'), where: 'into' });
        return;
      }
      if (editing) finish(true);
      var o = owner(e.target);
      e.preventDefault();
      e.stopPropagation();
      if (o) send({ pghl: 'pick', id: o.getAttribute('data-eid') });
    },
    true,
  );
  document.addEventListener(
    'dblclick',
    function (e) {
      var el = editable(e.target);
      var o = owner(e.target);
      e.preventDefault();
      if (!o) return;
      if (!el) return send({ pghl: 'noedit', id: o.getAttribute('data-eid') });
      if (editing && editing !== el) finish(true);
      editing = el;
      if (o.hasAttribute('draggable')) o.removeAttribute('draggable');
      before = el.innerText;
      el.setAttribute('contenteditable', 'true');
      el.focus();
      var r = document.createRange();
      r.selectNodeContents(el);
      var s = window.getSelection();
      s.removeAllRanges();
      s.addRange(r);
    },
    true,
  );
  document.addEventListener(
    'keydown',
    function (e) {
      if (!editing) return;
      if (e.key === 'Escape') (e.preventDefault(), finish(false));
      else if (e.key === 'Enter' && !e.shiftKey) (e.preventDefault(), finish(true));
    },
    true,
  );
  document.addEventListener(
    'focusout',
    function (e) {
      if (editing && e.target === editing) finish(true);
    },
    true,
  );
  document.addEventListener('submit', function (e) {
    e.preventDefault();
  }, true);

  // --- the toolbar on the selected element: up, down, duplicate, delete, whole section, new section below -------------------
  var labels = { move: 'Drag to move', up: 'Up', down: 'Down', dup: 'Duplicate', del: 'Delete', parent: 'Section', add: 'Add section', ai: 'AI', drop: 'Drop here', into: 'Drop into this column' };
  var bar = document.createElement('div');
  bar.id = 'pk-bar';
  var ACTS = [['move', '\u2817'], ['up', '\u2191'], ['down', '\u2193'], ['dup', '\u29C9'], ['parent', '\u25A2'], ['add', '+'], ['ai', '\u2728'], ['del', '\u2715']];
  ACTS.forEach(function (a) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('data-act', a[0]);
    b.textContent = a[1];
    bar.appendChild(b);
  });
  var selEl = null;
  // Moving an element on the page: drag the ⠿ handle (or the selected element itself) and drop it where the line shows.
  var moving = null;
  var handle = bar.querySelector('button[data-act="move"]');
  handle.setAttribute('draggable', 'true');
  handle.style.cursor = 'grab';
  function startMove(e) {
    if (!selEl || editing) return;
    moving = selEl.getAttribute('data-eid');
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      try {
        e.dataTransfer.setData('text/plain', 'pghl-move');
        e.dataTransfer.setDragImage(selEl, 20, 20);
      } catch (x) {}
    }
    selEl.classList.add('pk-moving');
  }
  function endMove() {
    if (selEl) selEl.classList.remove('pk-moving');
    moving = null;
    line.style.display = 'none';
  }
  handle.addEventListener('dragstart', startMove);
  handle.addEventListener('dragend', endMove);
  document.addEventListener('dragstart', function (e) {
    if (e.target === handle) return;
    if (selEl && !editing && e.target && e.target.nodeType === 1 && (e.target === selEl || selEl.contains(e.target))) startMove(e);
  });
  document.addEventListener('dragend', endMove);
  function place() {
    if (!selEl || !selEl.isConnected) return (bar.style.display = 'none');
    var r = selEl.getBoundingClientRect();
    bar.style.display = 'flex';
    var top = window.scrollY + r.top - 32;
    if (top < window.scrollY + 2) top = window.scrollY + r.top + 4;
    bar.style.top = top + 'px';
    var left = window.scrollX + r.right - bar.offsetWidth;
    bar.style.left = Math.max(4, left) + 'px';
  }
  bar.addEventListener(
    'click',
    function (e) {
      var b = e.target.closest && e.target.closest('button[data-act]');
      e.preventDefault();
      e.stopPropagation();
      if (b && selEl) send({ pghl: 'act', id: selEl.getAttribute('data-eid'), act: b.getAttribute('data-act') });
    },
    true,
  );
  window.addEventListener('scroll', place, { passive: true });
  window.addEventListener('resize', place);
  document.addEventListener('DOMContentLoaded', function () {
    document.body.appendChild(bar);
    document.body.appendChild(plus);
  });
  if (document.body) document.body.appendChild(bar), document.body.appendChild(plus);

  // --- drops from the editor's element list onto the page: a line shows where it lands ------------------------------------
  var line = document.createElement('div');
  line.id = 'pk-line';
  line.appendChild(document.createElement('span'));
  if (document.body) document.body.appendChild(line);
  var dropAt = null;
  function target(e) {
    var el = document.elementFromPoint(e.clientX, e.clientY);
    var o = owner(el);
    if (!o) return null;
    // nothing lands inside the element being moved
    if (moving) {
      var m = document.querySelector('[data-eid="' + moving + '"]');
      if (m && (m === o || m.contains(o))) return null;
    }
    var r = o.getBoundingClientRect();
    if (o.classList.contains('col')) return { el: o, where: 'into', r: r };
    return { el: o, where: e.clientY < r.top + r.height / 2 ? 'before' : 'after', r: r };
  }
  document.addEventListener('dragover', function (e) {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = moving ? 'move' : 'copy';
    var t = target(e);
    dropAt = t;
    if (!t) return (line.style.display = 'none');
    line.style.display = 'block';
    line.firstChild.textContent = t.where === 'into' ? labels.into : labels.drop;
    line.style.left = window.scrollX + t.r.left + 'px';
    line.style.width = t.r.width + 'px';
    line.style.top = window.scrollY + (t.where === 'before' ? t.r.top : t.where === 'into' ? t.r.top + t.r.height / 2 : t.r.bottom) - 2 + 'px';
  });
  document.addEventListener('dragleave', function (e) {
    if (!e.relatedTarget) line.style.display = 'none';
  });
  document.addEventListener('drop', function (e) {
    e.preventDefault();
    line.style.display = 'none';
    var t = dropAt || target(e);
    dropAt = null;
    if (t) send({ pghl: 'drop', id: t.el.getAttribute('data-eid'), where: t.where, move: moving || undefined });
    endMove();
  });

  // --- keys go to the editor (delete, duplicate, copy, paste, undo) unless a text is being edited ---------------------------
  document.addEventListener('keydown', function (e) {
    if (editing) return;
    var mod = e.ctrlKey || e.metaKey;
    if (e.key === 'Delete' || e.key === 'Backspace' || e.key === 'Escape' || (mod && /^[cvdzy]$/i.test(e.key)) || (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown'))) {
      e.preventDefault();
      send({ pghl: 'key', key: e.key, ctrl: mod, shift: e.shiftKey, alt: e.altKey });
    }
  });

  // The editor tells which element is selected: outline it and bring it into view.
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (e.source !== window.parent || !d || d.pghl !== 'sel') return;
    if (d.labels && typeof d.labels === 'object') {
      for (var k in labels) if (typeof d.labels[k] === 'string') labels[k] = d.labels[k];
      var bs = bar.querySelectorAll('button[data-act]');
      for (var j = 0; j < bs.length; j++) {
        var lb = labels[bs[j].getAttribute('data-act')] || '';
        bs[j].title = lb;
        bs[j].setAttribute('aria-label', lb);
      }
    }
    var old = document.querySelectorAll('.pk-sel');
    for (var i = 0; i < old.length; i++) old[i].classList.remove('pk-sel'), old[i].removeAttribute('draggable');
    selEl = null;
    if (!d.id) return place();
    var el = document.querySelector('[data-eid="' + String(d.id).replace(/[^A-Za-z0-9_-]/g, '') + '"]');
    if (!el) return place();
    el.classList.add('pk-sel');
    selEl = el;
    if (!el.classList.contains('col')) el.setAttribute('draggable', 'true');
    requestAnimationFrame(place);
    if (d.scroll) {
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) el.scrollIntoView({ block: 'center' });
    }
  });
  send({ pghl: 'ready' });
})();
