const statusEl = document.querySelector('#status');
const eventsEl = document.querySelector('#events');
const counterEl = document.querySelector('#counter');
const timeEl = document.querySelector('#server-time');
const pauseEl = document.querySelector('#pause');

let version = '', count = 0, paused = false, disposed = false;
let controller = null, timer = null;
async function poll() {
  if (paused || disposed || controller) return;
  const active = new AbortController();
  controller = active;
  let delay = 0;
  statusEl.textContent = 'Ожидание события…';
  try {
    const response = await fetch('events.php?since=' + encodeURIComponent(version),
      {cache: 'no-store', signal: active.signal});
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    if (typeof data.version !== 'string' || typeof data.changed !== 'boolean' ||
        !Array.isArray(data.events) || data.events.some(x => typeof x !== 'string'))
      throw new Error('Некорректный ответ');
    if (paused || disposed || active.signal.aborted) return;
    version = data.version;
    if (data.changed) {
      eventsEl.replaceChildren(...data.events.map(value => {
        const li = document.createElement('li');
        li.textContent = value;
        return li;
      }));
      statusEl.textContent = 'Получено обновление';
    } else {
      statusEl.textContent = 'Новых событий нет';
    }
    timeEl.textContent = data.serverTime;
  } catch (error) {
    if (!paused && !disposed && error.name !== 'AbortError') {
      statusEl.textContent = 'Ошибка: ' + error.message;
      delay = 2000;
    }
  } finally {
    controller = null;
    counterEl.textContent = ++count;
    if (!paused && !disposed) timer = setTimeout(poll, delay || 100);
  }
}
pauseEl.addEventListener('click', () => {
  paused = !paused;
  pauseEl.textContent = paused ? 'Продолжить' : 'Пауза';
  if (paused) {
    clearTimeout(timer);
    controller?.abort();
    statusEl.textContent = 'Опрос на паузе';
  } else poll();
});
window.addEventListener('pagehide', () => {
  disposed = true;
  clearTimeout(timer);
  controller?.abort();
});
poll();
