const statusEl = document.querySelector('#status');
const eventsEl = document.querySelector('#events');
const counterEl = document.querySelector('#counter');
const timeEl = document.querySelector('#server-time');
const intervalEl = document.querySelector('#interval');
const pauseEl = document.querySelector('#pause');

let count = 0, timer = null, controller = null;
let paused = false, inFlight = false, disposed = false;

function schedule() {
  clearTimeout(timer);
  if (!paused && !disposed) {
    timer = setTimeout(poll, Number(intervalEl.value));
  }
}

async function poll() {
  if (paused || disposed || inFlight) return;
  inFlight = true;
  controller = new AbortController();
  const active = controller;
  try {
    const response = await fetch('events.php', {
      cache: 'no-store', signal: active.signal
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    if (!Array.isArray(data.events) ||
        data.events.some(value => typeof value !== 'string')) {
      throw new Error('Некорректный JSON');
    }
    if (paused || disposed || active.signal.aborted) return;
    eventsEl.replaceChildren(...data.events.map(value => {
      const li = document.createElement('li');
      li.textContent = value;
      return li;
    }));
    statusEl.textContent = 'Обновлено: ' + new Date().toLocaleTimeString();
    timeEl.textContent = data.serverTime;
  } catch (error) {
    if (!paused && !disposed && error.name !== 'AbortError') {
      statusEl.textContent = 'Ошибка: ' + error.message;
    }
  } finally {
    counterEl.textContent = ++count;
    controller = null;
    inFlight = false;
    schedule();
  }
}

pauseEl.addEventListener('click', () => {
  paused = !paused;
  pauseEl.textContent = paused ? 'Продолжить' : 'Пауза';
  if (paused) {
    clearTimeout(timer);
    controller?.abort();
    statusEl.textContent = 'Опрос на паузе';
  } else {
    statusEl.textContent = 'Ожидание';
    if (!inFlight) poll();
  }
});

intervalEl.addEventListener('change', () => {
  if (!inFlight && !paused) schedule();
});
window.addEventListener('pagehide', () => {
  disposed = true;
  clearTimeout(timer);
  controller?.abort();
});

poll();
