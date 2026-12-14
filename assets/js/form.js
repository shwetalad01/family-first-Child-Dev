/* Enquiry form: custom dropdown pickers, chips, validation, submit and thank-you panel.
   No dependencies. Works with the keyboard and screen readers; without JavaScript the form
   still posts to /enquiry.php and the option lists show as plain radio and checkbox lists. */
(function () {
  var form = document.getElementById('enquiry-form');
  if (!form) return;

  var card = document.getElementById('enquiry-card');
  var thanks = document.getElementById('thanks');
  var errBox = document.getElementById('form-error');
  var submitBtn = document.getElementById('submit-btn');
  var topics = window.FF_TOPICS || {};
  var pickers = [].slice.call(form.querySelectorAll('.picker'));
  var openPicker = null;

  document.getElementById('ts').value = String(Date.now());

  /* ---------- pickers ---------- */
  function visibleInputs(p) {
    return [].slice.call(p.querySelectorAll('.picker-options li:not([hidden]) input'));
  }

  function setOpen(p, open, returnFocus) {
    var btn = p.querySelector('.picker-btn');
    p.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      if (openPicker && openPicker !== p) setOpen(openPicker, false, false);
      openPicker = p;
      var panel = p.querySelector('.picker-panel');
      var r = panel.getBoundingClientRect();
      var over = r.bottom - (window.innerHeight - 16);
      if (over > 0) window.scrollBy({ top: Math.min(over, r.top - 80), behavior: 'smooth' });
      var focusTarget = p.querySelector('.picker-search input') ||
        p.querySelector('input:checked') || visibleInputs(p)[0];
      if (focusTarget && p.dataset.picker === 'multi' && window.matchMedia('(pointer: coarse)').matches) focusTarget = visibleInputs(p)[0];
      if (focusTarget) setTimeout(function () { focusTarget.focus({ preventScroll: true }); }, 40);
    } else {
      if (openPicker === p) openPicker = null;
      if (returnFocus) btn.focus();
    }
  }

  function refreshPicker(p) {
    var checked = [].slice.call(p.querySelectorAll('input:checked'));
    var val = p.querySelector('.picker-value');
    var multi = p.dataset.picker === 'multi';
    var text = p.dataset.empty;
    if (checked.length) {
      if (multi) text = checked.length === 1 ? '1 topic selected' : checked.length + ' topics selected';
      else text = checked[0].parentNode.querySelector('.option-text').textContent;
    }
    val.textContent = text;
    val.classList.toggle('is-placeholder', !checked.length);
    var count = p.querySelector('.picker-count');
    if (count) count.textContent = checked.length + ' selected';
    if (multi) renderChips(p, checked);
  }

  function renderChips(p, checked) {
    var list = document.getElementById('topic-chips');
    var clear = document.getElementById('topics-clear');
    list.textContent = '';
    checked.forEach(function (inp) {
      var li = document.createElement('li');
      li.className = 'chip';
      var b = document.createElement('b'); b.textContent = inp.value;
      var span = document.createElement('span'); span.textContent = inp.getAttribute('data-title');
      var x = document.createElement('button');
      x.type = 'button';
      x.setAttribute('aria-label', 'Remove topic ' + inp.value + ', ' + inp.getAttribute('data-title'));
      x.innerHTML = '<svg aria-hidden="true" focusable="false"><use href="#i-close"/></svg>';
      x.addEventListener('click', function () {
        var next = li.nextElementSibling || li.previousElementSibling;
        inp.checked = false;
        refreshPicker(p);
        updateLinks();
        var target = next && next.querySelector('button');
        (target || p.querySelector('.picker-btn')).focus();
      });
      li.appendChild(b); li.appendChild(span); li.appendChild(x);
      list.appendChild(li);
    });
    clear.hidden = checked.length < 2;
  }

  pickers.forEach(function (p) {
    var btn = p.querySelector('.picker-btn');
    var panel = p.querySelector('.picker-panel');
    var multi = p.dataset.picker === 'multi';

    btn.addEventListener('click', function () { setOpen(p, !p.classList.contains('is-open'), false); });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' && !p.classList.contains('is-open')) { e.preventDefault(); setOpen(p, true, false); }
    });
    panel.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(p, false, true); return; }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target.type !== 'search') {
        var list = visibleInputs(p);
        var i = list.indexOf(e.target);
        if (multi || e.target.type === 'checkbox') {
          e.preventDefault();
          var n = list[i + (e.key === 'ArrowDown' ? 1 : -1)];
          if (n) n.focus();
        }
      } else if (e.key === 'ArrowDown' && e.target.type === 'search') {
        e.preventDefault();
        var first = visibleInputs(p)[0];
        if (first) first.focus();
      }
    });
    panel.addEventListener('change', function (e) {
      if (e.target.type === 'search') return;
      refreshPicker(p);
      clearError(p.closest('.field'));
      updateLinks();
      if (!multi) setOpen(p, false, true);
    });
    p.addEventListener('focusout', function () {
      setTimeout(function () {
        if (p.classList.contains('is-open') && !p.contains(document.activeElement)) setOpen(p, false, false);
      }, 0);
    });

    var done = p.querySelector('.picker-done');
    if (done) done.addEventListener('click', function () { setOpen(p, false, true); });

    var search = p.querySelector('.picker-search input');
    if (search) {
      var empty = p.querySelector('.picker-empty');
      search.addEventListener('input', function () {
        var q = search.value.trim().toLowerCase();
        var shown = 0;
        [].slice.call(p.querySelectorAll('.picker-options li')).forEach(function (li) {
          var hit = !q || li.getAttribute('data-search').indexOf(q) !== -1;
          li.hidden = !hit;
          if (hit) shown++;
        });
        empty.hidden = shown !== 0;
      });
    }
    refreshPicker(p);
  });

  document.addEventListener('click', function (e) {
    if (openPicker && !openPicker.contains(e.target)) setOpen(openPicker, false, false);
  });

  document.getElementById('topics-clear').addEventListener('click', function () {
    var p = form.querySelector('[data-picker="multi"]');
    [].slice.call(p.querySelectorAll('input:checked')).forEach(function (i) { i.checked = false; });
    refreshPicker(p);
    updateLinks();
    p.querySelector('.picker-btn').focus();
  });

  /* ---------- selected-topic links (email and WhatsApp open an editable draft; nothing is sent automatically) ---------- */
  function selectedTopics() {
    return [].slice.call(form.querySelectorAll('input[name="topics"]:checked')).map(function (i) {
      return 'Topic ' + i.value + ': ' + i.getAttribute('data-title');
    });
  }
  function updateLinks() {
    var sel = selectedTopics();
    var subject = 'Professional Development & Learning enquiry';
    var body = 'Hello familyFIRST, I would like to discuss training for our school.';
    if (sel.length) {
      subject += sel.length === 1 ? ': ' + sel[0] : ' (' + sel.length + ' topics)';
      body += '\n\nTopics I am interested in:\n- ' + sel.join('\n- ');
    }
    var mail = document.getElementById('mail-link');
    var wa = document.getElementById('wa-link');
    if (mail) mail.href = 'mailto:hello@familyfirst.ae?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    if (wa) wa.href = 'https://wa.me/971507576100?text=' + encodeURIComponent(body);
  }

  /* ---------- preselect ?topic=NN (unknown ids are ignored) ---------- */
  (function () {
    var m = /[?&]topic=(\d{1,2})(?:&|$)/.exec(location.search);
    if (!m) return;
    var id = ('0' + parseInt(m[1], 10)).slice(-2);
    if (!topics[id]) return;
    var inp = form.querySelector('input[name="topics"][value="' + id + '"]');
    if (inp) { inp.checked = true; refreshPicker(form.querySelector('[data-picker="multi"]')); }
  })();
  updateLinks();

  /* ---------- validation ---------- */
  function fieldOf(el) { return el.closest('.field'); }
  function showError(f) { f.classList.add('has-error'); var c = f.querySelector('.input, .picker-btn'); if (c) c.setAttribute('aria-invalid', 'true'); }
  function clearError(f) { if (!f) return; f.classList.remove('has-error'); var c = f.querySelector('.input, .picker-btn'); if (c) c.removeAttribute('aria-invalid'); }

  var rules = {
    first_name: function (v) { return v.trim().length > 0; },
    last_name: function (v) { return v.trim().length > 0; },
    mobile: function (v) { var d = v.replace(/\D/g, ''); return /^[+\d][\d\s().\-]*$/.test(v.trim()) && d.length >= 7 && d.length <= 15; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }
  };

  function validate() {
    var firstBad = null;
    Object.keys(rules).forEach(function (name) {
      var el = form.elements[name];
      var f = fieldOf(el);
      if (rules[name](el.value)) clearError(f); else { showError(f); if (!firstBad) firstBad = el; }
    });
    var svc = form.querySelector('input[name="service"]:checked');
    var sf = document.getElementById('service-btn').closest('.field');
    if (svc) clearError(sf); else { showError(sf); if (!firstBad) firstBad = document.getElementById('service-btn'); }
    return firstBad;
  }

  Object.keys(rules).forEach(function (name) {
    var el = form.elements[name];
    el.addEventListener('blur', function () {
      if (!el.value) return;
      if (rules[name](el.value)) clearError(fieldOf(el)); else showError(fieldOf(el));
    });
    el.addEventListener('input', function () { if (fieldOf(el).classList.contains('has-error') && rules[name](el.value)) clearError(fieldOf(el)); });
  });

  /* ---------- submit ---------- */
  function payload() {
    var d = {
      first_name: form.elements.first_name.value.trim(),
      last_name: form.elements.last_name.value.trim(),
      mobile: form.elements.mobile.value.trim(),
      email: form.elements.email.value.trim(),
      service: (form.querySelector('input[name="service"]:checked') || {}).value || '',
      topics: [].slice.call(form.querySelectorAll('input[name="topics"]:checked')).map(function (i) { return i.value + ' ' + i.getAttribute('data-title'); }),
      website: form.elements.website.value,
      ts: form.elements.ts.value
    };
    return d;
  }

  function showThanks(d) {
    document.getElementById('thanks-name').textContent = d.first_name;
    var dl = document.getElementById('thanks-summary');
    dl.textContent = '';
    function row(k, v) {
      var dt = document.createElement('dt'); dt.textContent = k;
      var dd = document.createElement('dd'); dd.textContent = v;
      dl.appendChild(dt); dl.appendChild(dd);
    }
    row('Service', d.service);
    row('Topics', d.topics.length ? d.topics.join('; ') : 'None chosen yet');
    row('Reply to', d.email);
    card.classList.add('is-done');
    thanks.classList.add('is-visible');
    thanks.focus({ preventScroll: true });
    card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errBox.classList.remove('is-visible');
    var bad = validate();
    if (bad) { bad.focus(); return; }
    var d = payload();
    submitBtn.disabled = true;
    if (form.dataset.demo) { setTimeout(function () { showThanks(d); submitBtn.disabled = false; submitBtn.textContent = 'Send enquiry'; }, 700); submitBtn.textContent = 'Sending\u2026'; return; }
    var label = submitBtn.textContent;
    submitBtn.textContent = 'Sending\u2026';
    fetch(form.getAttribute('action'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(d)
    }).then(function (r) {
      return r.json().then(function (j) { return { ok: r.ok && j && j.ok, status: r.status }; }, function () { return { ok: false }; });
    }).then(function (res) {
      if (res.ok) { showThanks(d); return; }
      throw new Error('send failed');
    }).catch(function () {
      errBox.classList.add('is-visible');
      errBox.focus();
    }).then(function () {
      submitBtn.disabled = false;
      submitBtn.textContent = label;
    });
  });

  document.getElementById('send-another').addEventListener('click', function () {
    form.reset();
    pickers.forEach(refreshPicker);
    [].slice.call(form.querySelectorAll('.has-error')).forEach(clearError);
    updateLinks();
    document.getElementById('ts').value = String(Date.now());
    thanks.classList.remove('is-visible');
    card.classList.remove('is-done');
    form.elements.first_name.focus();
  });
})();
