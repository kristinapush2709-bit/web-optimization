// Laboratory 6: opt-in site analytics, without session replay.
(() => {
  'use strict';
  const id = 115191290;
  const key = 'trail-lab06-analytics';
  let preference = null;
  try { preference = localStorage.getItem(key); } catch {}
  let started = false;

  function startAnalytics() {
    if (started) return;
    started = true;
    window.ym = window.ym || function () {
      (window.ym.a = window.ym.a || []).push(arguments);
    };
    window.ym.l = Date.now();
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + id;
    document.head.appendChild(script);
    window.ym(id, 'init', {
      accurateTrackBounce: true, trackLinks: false, clickmap: false,
      webvisor: false, referrer: document.referrer, url: location.href
    });
  }

  function savePreference(value) {
    preference = value;
    try { localStorage.setItem(key, value); } catch {}
  }

  const panel = document.createElement('section');
  panel.className = 'analytics-notice';
  panel.setAttribute('aria-label', 'Согласие на аналитику');
  panel.innerHTML = '<p>Учебный сайт может передавать сведения о просмотрах страниц в Яндекс.Метрику для анализа посещаемости. Запись действий и форм отключена. <a href="https://yandex.ru/legal/confidential/" target="_blank" rel="noopener noreferrer">Политика конфиденциальности Яндекса</a>.</p><div class="analytics-actions"><button type="button" data-choice="yes">Разрешить аналитику</button><button type="button" data-choice="no">Не разрешать</button></div>';
  document.body.appendChild(panel);
  panel.hidden = preference !== null;
  panel.addEventListener('click', event => {
    const choice = event.target.closest('button[data-choice]');
    if (!choice) return;
    savePreference(choice.dataset.choice);
    panel.hidden = true;
    if (preference === 'yes') startAnalytics();
    else if (started) location.reload();
  });
  document.getElementById('analytics-settings')?.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
  });
  if (preference === 'yes') startAnalytics();
})();
