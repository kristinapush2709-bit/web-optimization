<?php
declare(strict_types=1);
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    header('Allow: GET');
    exit;
}
header('Content-Type: text/event-stream; charset=utf-8');
header('Cache-Control: no-cache, no-transform');
header('X-Accel-Buffering: no');
@ini_set('zlib.output_compression', '0');
while (ob_get_level() > 0) ob_end_flush();
function sendEvent(string $name, array $data, ?string $id = null): void {
    if ($id !== null) echo "id: {$id}\n";
    echo "event: {$name}\n";
    echo 'data: ' . json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR) . "\n\n";
    flush();
}
echo "retry: 1500\n\n";
flush();
$lastVersion = null;
$deadline = microtime(true) + 20;
$heartbeat = microtime(true) + 5;
while (!connection_aborted() && microtime(true) < $deadline) {
    try {
        $raw = file_get_contents(__DIR__ . '/events.json');
        if ($raw === false) throw new RuntimeException('File unavailable');
        $events = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        if (!is_array($events) || !array_is_list($events)) throw new RuntimeException('Invalid data');
        foreach ($events as $item) {
            if (!is_string($item)) throw new RuntimeException('Invalid event');
        }
        $version = hash('sha256', $raw);
        if ($version !== $lastVersion) {
            sendEvent('notification', ['events' => $events, 'serverTime' => date('c')], $version);
            $lastVersion = $version;
        }
    } catch (Throwable $e) {
        sendEvent('stream-error', ['message' => 'Не удалось прочитать уведомления']);
        break;
    }
    if (microtime(true) >= $heartbeat) {
        echo ": heartbeat\n\n";
        flush();
        $heartbeat = microtime(true) + 5;
    }
    usleep(200000);
}
