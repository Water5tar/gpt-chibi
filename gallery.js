(() => {
  'use strict';
  const all = selector => Array.from(document.querySelectorAll(selector));
  const byId = id => document.getElementById(id);
  const cards = all('.cards article');
  const picker = document.querySelector('select');
  const dialog = document.querySelector('dialog');
  const photo = byId('large');
  const toast = byId('toast');
  const surfaceButtons = all('[data-color]');
  const home = location.href.split(/[?#]/)[0];
  let base = home;
  let group = cards;
  let selected;
  let timer;

  function filter() {
    const added = picker.value === 'extra';
    base = added ? home + '?view=extra' : home;
    group = cards.filter(card => added ? card.hasAttribute('data-extra') : !picker.value || card.dataset.label === picker.value);
    cards.forEach(card => { card.hidden = !group.includes(card); });
  }
  picker.addEventListener('change', () => {
    filter();
    history.replaceState(null, '', base);
  });
  if (new URLSearchParams(location.search).get('view') === 'extra') picker.value = 'extra';
  filter();

  function apply(color) {
    document.documentElement.dataset.surface = color;
    surfaceButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.color === color)));
  }
  surfaceButtons.forEach(button => button.addEventListener('click', () => apply(button.dataset.color)));

  function notify(text) {
    clearTimeout(timer);
    (dialog.open ? dialog : document.body).append(toast);
    toast.textContent = text;
    toast.classList.add('on');
    timer = setTimeout(() => toast.classList.remove('on'), 2000);
  }
  const linkFor = card => base + '#pic-' + card.dataset.id;
  all('[data-copy]').forEach(button => button.addEventListener('click', async () => {
    const detail = dialog.open && selected;
    const url = detail ? linkFor(selected) : base;
    try {
      await navigator.clipboard.writeText(url);
      notify(detail ? '已复制这张图的链接' : '已复制图册链接');
    } catch {
      window.prompt('长按或按 Ctrl+C 复制链接', url);
    }
  }));

  function show(card) {
    if (!group.includes(card)) {
      picker.value = '';
      filter();
    }
    selected = card;
    const source = card.querySelector('.one');
    const thumb = card.querySelector('img');
    byId('viewer-title').textContent = thumb.alt;
    byId('position').textContent = (group.indexOf(card) + 1) + ' / ' + group.length;
    byId('prev').hidden = byId('next-pic').hidden = group.length <= 1;
    byId('save').href = byId('open-png').href = source.href;
    byId('save').download = source.download;
    if (!dialog.open) dialog.showModal();
    photo.alt = thumb.alt;
    photo.src = thumb.src;
    const original = new Image();
    original.onload = () => { if (selected === card && dialog.open) photo.src = original.src; };
    original.onerror = () => {
      if (selected === card && dialog.open) notify('原图加载失败，可点右下方下载重试');
    };
    original.src = source.href;
  }
  function step(dir) {
    if (group.length < 2) return;
    const index = (group.indexOf(selected) + dir + group.length) % group.length;
    const next = group[index];
    history.replaceState(history.state, '', linkFor(next));
    show(next);
  }
  function restore() {
    const card = cards.find(item => '#pic-' + item.dataset.id === location.hash);
    if (card) show(card);
    else if (dialog.open) dialog.close();
  }
  function dismiss() {
    if (history.state && history.state.fromGallery) history.back();
    else {
      history.replaceState(null, '', base);
      dialog.close();
    }
  }
  if (typeof dialog.showModal === 'function') {
    cards.forEach(card => card.querySelector('.full').addEventListener('click', ev => {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
      ev.preventDefault();
      history.pushState({fromGallery:true}, '', linkFor(card));
      show(card);
    }));
    byId('prev').addEventListener('click', () => step(-1));
    byId('next-pic').addEventListener('click', () => step(1));
    byId('close-box').addEventListener('click', dismiss);
    dialog.addEventListener('cancel', ev => { ev.preventDefault(); dismiss(); });
    dialog.addEventListener('click', ev => {
      if (ev.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) dismiss();
    });
    dialog.addEventListener('keydown', ev => {
      if (ev.key === 'ArrowLeft') step(-1);
      if (ev.key === 'ArrowRight') step(1);
    });
    dialog.addEventListener('close', () => {
      selected = null;
      photo.removeAttribute('src');
      toast.classList.remove('on');
    });
    let start;
    const canvas = document.querySelector('.canvas');
    canvas.addEventListener('touchstart', ev => {
      start = ev.touches.length === 1 ? ev.touches[0] : null;
    }, {passive:true});
    canvas.addEventListener('touchend', ev => {
      if (!start || ev.touches.length > 0) return;
      const end = ev.changedTouches[0];
      const dx = end.clientX - start.clientX;
      const dy = end.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.6) step(dx < 0 ? 1 : -1);
    }, {passive:true});
    window.addEventListener('popstate', restore);
    restore();
  }
  document.documentElement.classList.add('ready');
})();
