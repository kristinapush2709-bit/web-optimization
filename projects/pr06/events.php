<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    header('Allow: GET');
    echo json_encode(['error' => 'Разрешён только GET'], JSON_UNESCAPED_UNICODE);
    exit;
}
$path = __DIR__ . '/events.json';
try {
    $raw = file_get_contents($path);
    if ($raw === false) throw new RuntimeException('Файл недоступен');
    $events = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
    if (!is_array($events) || !array_is_list($events)) {
        throw new RuntimeException('Ожидался массив уведомлений');
    }
    foreach ($events as $value) {
        if (!is_string($value)) throw new RuntimeException('Ожидался текст');
    }
    echo json_encode(
        ['events' => $events, 'serverTime' => date('c')],
        JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR
    );
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Не удалось прочитать уведомления'], JSON_UNESCAPED_UNICODE);
}
