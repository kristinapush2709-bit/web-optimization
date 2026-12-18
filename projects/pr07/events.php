<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    header('Allow: GET');
    echo json_encode(['error' => 'GET required']);
    exit;
}
$since = filter_input(INPUT_GET, 'since', FILTER_UNSAFE_RAW) ?? '';
if (!is_string($since) || ($since !== '' && !preg_match('/^[a-f0-9]{64}$/D', $since))) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid version']);
    exit;
}
$deadline = microtime(true) + 10;
try {
    do {
        $raw = file_get_contents(__DIR__ . '/events.json');
        if ($raw === false) throw new RuntimeException('Cannot read events');
        $events = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        if (!is_array($events) || !array_is_list($events)) throw new RuntimeException('Invalid events');
        foreach ($events as $event) {
            if (!is_string($event)) throw new RuntimeException('Invalid event');
        }
        $version = hash('sha256', $raw);
        $changed = $version !== $since;
        if ($changed || microtime(true) >= $deadline) break;
        usleep(200000);
    } while (true);
    echo json_encode(['events' => $changed ? $events : [], 'version' => $version,
        'changed' => $changed, 'serverTime' => date('c')], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Events unavailable']);
}
