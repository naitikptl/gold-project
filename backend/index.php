<?php
// File: backend/index.php

// Enable error reporting for debugging
error_reporting(E_ALL);
ini_set('display_errors', 1);
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/php_errors.log');

// Set CORS headers for all requests
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, ['http://localhost:5173', 'http://localhost:5174', 'http://127.0.0.1:5173', 'http://127.0.0.1:5174'])) {
    header('Access-Control-Allow-Origin: ' . $origin);
} else {
    header('Access-Control-Allow-Origin: http://localhost:5174');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Max-Age: 86400'); // Cache preflight for 24 hours
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Get the request URI and parse it
$requestUri = $_SERVER['REQUEST_URI'];
$path = parse_url($requestUri, PHP_URL_PATH);

// Route API requests
if (strpos($path, '/api/auth') !== false) {
    include __DIR__ . '/api/auth.php';
    exit();
} elseif (strpos($path, '/api/shops') !== false) {
    include __DIR__ . '/api/shops.php';
    exit();
} elseif (strpos($path, '/api/bills') !== false) {
    include __DIR__ . '/api/bills.php';
    exit();
} elseif (strpos($path, '/api/customers') !== false) {
    include __DIR__ . '/api/customers.php';
    exit();
} elseif (strpos($path, '/api/gold-rates') !== false) {
    include __DIR__ . '/api/gold-rates.php';
    exit();
} else {
    // Root endpoint - API info
    echo json_encode([
        'success' => true,
        'message' => 'Gold Shop Management API',
        'version' => '1.0.0',
        'endpoints' => [
            '/api/auth' => 'Authentication endpoints',
            '/api/shops' => 'Shop management endpoints',
            '/api/bills' => 'Bill management endpoints',
            '/api/customers' => 'Customer management endpoints',
            '/api/gold-rates' => 'Gold rates management endpoints'
        ]
    ]);
}
?>