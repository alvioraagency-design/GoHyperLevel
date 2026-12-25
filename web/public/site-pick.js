// The page editor's live preview (web/src/pages/site/Editor.tsx): a click on the page selects the element in the editor,
// a double click on a text edits it in place. Talks to the editor with postMessage only; the preview frame is sandboxed.
(function () {
  if (window.parent === window) return;
  var css = document.createElement('style');
  css.textContent =
    '[data-eid]{cursor:pointer}' +
    '.pk-hover{outline:2px dashed #f97316!important;outline-offset:-2px}' +
    '.pk-sel{outline:2px solid #f97316!important;outline-offset:-2px}' +
    '[contenteditable="true"]{outline:2px solid #16a34a!important;outline-offset:2px;cursor:text!important;background:rgba(22,163,74,.06)}';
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

  document.addEventListener(
    'mouseover',
    function (e) {
      var o = owner(e.target);
      if (hover && hover !== o) hover.classList.remove('pk-hover');
      hover = o;
      if (o) o.classList.add('pk-hover');
    },
    true,
  );
  document.addEventListener(
    'click',
    function (e) {
      if (editing && editing.contains(e.target)) return;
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

  // The editor tells which element is selected: outline it and bring it into view.
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (e.source !== window.parent || !d || d.pghl !== 'sel') return;
    var old = document.querySelectorAll('.pk-sel');
    for (var i = 0; i < old.length; i++) old[i].classList.remove('pk-sel');
    if (!d.id) return;
    var el = document.querySelector('[data-eid="' + String(d.id).replace(/[^A-Za-z0-9_-]/g, '') + '"]');
    if (!el) return;
    el.classList.add('pk-sel');
    if (d.scroll) {
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) el.scrollIntoView({ block: 'center' });
    }
  });
  send({ pghl: 'ready' });
})();
