const statusEl = document.querySelector('#status');
const eventsEl = document.querySelector('#events');
const counterEl = document.querySelector('#counter');
const timeEl = document.querySelector('#server-time');
const pauseEl = document.querySelector('#pause');
let source = null;
let received = 0;
function connect() {
  if (source) return;
  statusEl.textContent = 'Подключение…';
  const active = new EventSource('stream.php');
  source = active;
  active.addEventListener('open', () => {
    if (source === active) statusEl.textContent = 'Соединение открыто';
  });
  active.addEventListener('notification', e => {
    if (source !== active) return;
    try {
      const data = JSON.parse(e.data);
      if (!Array.isArray(data.events) || data.events.some(x => typeof x !== 'string'))
        throw new Error('Invalid events');
      eventsEl.replaceChildren(...data.events.map(value => {
        const li = document.createElement('li');
        li.textContent = value;
        return li;
      }));
      timeEl.textContent = data.serverTime;
      counterEl.textContent = ++received;
      statusEl.textContent = 'Получено обновление';
    } catch {
      statusEl.textContent = 'Ошибка формата данных';
    }
  });
  active.addEventListener('stream-error', e => {
    if (source === active) statusEl.textContent = JSON.parse(e.data).message;
  });
  active.addEventListener('error', () => {
    if (source === active) statusEl.textContent = active.readyState === EventSource.CLOSED
      ? 'Соединение закрыто' : 'Переподключение…';
  });
}
function disconnect() {
  source?.close();
  source = null;
}
pauseEl.addEventListener('click', () => {
  if (source) {
    disconnect();
    pauseEl.textContent = 'Продолжить';
    statusEl.textContent = 'Соединение остановлено';
  } else {
    pauseEl.textContent = 'Пауза';
    connect();
  }
});
window.addEventListener('pagehide', disconnect);
connect();
