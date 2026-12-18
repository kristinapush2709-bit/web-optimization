const statusEl = document.querySelector('#status');
const list = document.querySelector('#messages');
const form = document.querySelector('#form');
const input = document.querySelector('#message');
const send = document.querySelector('#send');
const toggle = document.querySelector('#toggle');
const errorEl = document.querySelector('#error');
let socket = null;
function append(item) {
  const li = document.createElement('li');
  li.textContent = item.text;
  list.append(li);
}
function connect() {
  const scheme = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const address = scheme + '//' + location.host + '/ws';
  const active = new WebSocket(address);
  socket = active;
  statusEl.textContent = 'Подключение…';
  toggle.textContent = 'Отключиться';
  active.onopen = () => {
    if (socket !== active) return;
    statusEl.textContent = 'Соединение открыто';
    send.disabled = false;
  };
  active.onmessage = event => {
    if (socket !== active) return;
    try {
      const data = JSON.parse(event.data);
      if (data.type === 'history') {
        list.replaceChildren();
        data.messages.forEach(append);
      } else if (data.type === 'message') append(data.message);
      else if (data.type === 'error') errorEl.textContent = data.message;
    } catch { errorEl.textContent = 'Некорректный ответ'; }
  };
  active.onerror = () => { if (socket === active) errorEl.textContent = 'Ошибка соединения'; };
  active.onclose = () => {
    if (socket !== active) return;
    socket = null;
    statusEl.textContent = 'Соединение закрыто';
    toggle.textContent = 'Подключиться';
    send.disabled = true;
  };
}
form.addEventListener('submit', event => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text || socket?.readyState !== WebSocket.OPEN) return;
  socket.send(JSON.stringify({text}));
  input.value = '';
  errorEl.textContent = '';
});
toggle.addEventListener('click', () => {
  if (socket) socket.close(1000);
  else connect();
});
window.addEventListener('pagehide', () => socket?.close());
connect();
