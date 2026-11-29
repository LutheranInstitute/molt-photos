// æ://motion_pictures · sala + viewer (GPL-3.0-or-later). No network calls beyond this site.
(function () {
  var me = document.currentScript && document.currentScript.src;
  if ('serviceWorker' in navigator && me && location.protocol === 'https:') {
    var root = new URL('../', me);
    navigator.serviceWorker.register(new URL('sw.js', root).href, { scope: root.pathname }).catch(function () {});
  }
  var v = document.getElementById('v');
  if (!v) return;
  var list = document.getElementById('script');
  var items = [].slice.call(list.querySelectorAll('li'));
  var cap = document.getElementById('cap');
  var btns = [].slice.call(document.querySelectorAll('.cc button'));
  var lang;
  try { lang = localStorage.getItem('molt.cc'); } catch (e) {}
  if (!lang) lang = list.getAttribute('data-default') || 'es';
  function text(li) {
    var t = li.querySelectorAll('.tx');
    return (lang === 'en' ? t[1] : t[0]).textContent;
  }
  function tracks(fs) {
    for (var i = 0; i < v.textTracks.length; i++) {
      var tt = v.textTracks[i];
      tt.mode = (fs && tt.language === lang) ? 'showing' : 'disabled';
    }
  }
  function set(l) {
    lang = l;
    try { localStorage.setItem('molt.cc', l); } catch (e) {}
    btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === l)); });
    tracks(!!document.fullscreenElement);
    tick();
  }
  function tick() {
    var t = v.currentTime, cur = null;
    items.forEach(function (li) {
      var on = t >= +li.getAttribute('data-s') && t <= +li.getAttribute('data-e') + 0.3;
      li.classList.toggle('on', on);
      if (on) cur = li;
    });
    cap.textContent = (cur && lang !== 'off') ? text(cur) : '';
  }
  btns.forEach(function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-lang')); }); });
  list.addEventListener('click', function (e) {
    var b = e.target.closest('[data-seek]');
    if (!b) return;
    v.currentTime = +b.getAttribute('data-seek');
    v.play().catch(function () {});
  });
  v.addEventListener('timeupdate', tick);
  v.addEventListener('seeked', tick);
  document.addEventListener('fullscreenchange', function () { tracks(!!document.fullscreenElement); });
  set(lang);
})();
