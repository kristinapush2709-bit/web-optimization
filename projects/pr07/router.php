<?php
// The development server may fall back to index.html for a missing route.
// Return a real 404 if the notifications endpoint has been disabled.
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if ($path === '/events.php' && !is_file(__DIR__ . '/events.php')) {
    http_response_code(404);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Endpoint unavailable']);
    return true;
}
return false;
