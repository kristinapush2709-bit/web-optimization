import json
from datetime import datetime, timezone
from pathlib import Path
from aiohttp import web, WSMsgType

ROOT = Path(__file__).resolve().parent
clients = set()
history = []

async def index(request):
    return web.FileResponse(ROOT / 'index.html')

async def script(request):
    return web.FileResponse(ROOT / 'chat.js')

async def broadcast(payload):
    for client in tuple(clients):
        if client.closed:
            clients.discard(client)
            continue
        try:
            await client.send_json(payload)
        except (ConnectionError, RuntimeError):
            clients.discard(client)

async def websocket(request):
    ws = web.WebSocketResponse(heartbeat=20, max_msg_size=4096)
    await ws.prepare(request)
    clients.add(ws)
    await ws.send_json({'type': 'history', 'messages': history[-30:]})
    try:
        async for message in ws:
            if message.type != WSMsgType.TEXT:
                continue
            try:
                payload = json.loads(message.data)
                if not isinstance(payload, dict):
                    raise ValueError()
                text = payload.get('text')
                if not isinstance(text, str) or not text.strip() or len(text.strip()) > 300:
                    raise ValueError()
            except (ValueError, TypeError):
                await ws.send_json({'type': 'error', 'message': 'Введите сообщение от 1 до 300 символов'})
                continue
            item = {'text': text.strip(), 'time': datetime.now(timezone.utc).isoformat(timespec='seconds')}
            history.append(item)
            del history[:-30]
            await broadcast({'type': 'message', 'message': item})
    finally:
        clients.discard(ws)
    return ws

app = web.Application()
app.add_routes([web.get('/', index), web.get('/index.html', index),
                web.get('/chat.js', script), web.get('/ws', websocket)])
if __name__ == '__main__':
    web.run_app(app, host='127.0.0.1', port=8080)
