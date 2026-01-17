<?php
// File: backend/index.php

// Set CORS headers for all requests
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, ['http://localhost:5173', 'http://localhost:5174'])) {
    header('Access-Control-Allow-Origin: ' . $origin);
} else {
    header('Access-Control-Allow-Origin: http://localhost:5173');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once 'config/database.php';
require_once 'utils/response.php';

// Simple routing
$request = $_SERVER['REQUEST_URI'];
$path = parse_url($request, PHP_URL_PATH);
$segments = explode('/', trim($path, '/'));

// Remove 'backend' from segments if present
if (!empty($segments) && $segments[0] === 'backend') {
    array_shift($segments);
}

// Basic routing logic
if (empty($segments) || $segments[0] === '') {
    // Root endpoint - API info
    Response::success([
        'name' => 'Gold Shop Management API',
        'version' => '1.0.0',
        'endpoints' => [
            '/api/auth' => 'Authentication endpoints',
            '/api/shops' => 'Shop management endpoints',
            '/api/bills' => 'Bill management endpoints',
            '/api/customers' => 'Customer management endpoints',
            '/api/gold-rates' => 'Gold rates management endpoints'
        ]
    ], 'Welcome to Gold Shop Management API');
}

$endpoint = $segments[0] ?? '';

switch ($endpoint) {
    case 'api':
        // Handle API routes
        $module = $segments[1] ?? '';
        
        switch ($module) {
            case 'auth':
                require_once 'api/auth.php';
                break;
            case 'shops':
                require_once 'api/shops.php';
                break;
            case 'bills':
                require_once 'api/bills.php';
                break;
            case 'customers':
                require_once 'api/customers.php';
                break;
            case 'gold-rates':
                require_once 'api/gold-rates.php';
                break;
            default:
                Response::notFound('API endpoint not found');
        }
        break;
    
    case 'health':
        // Health check endpoint
        try {
            $database = new Database();
            $db = $database->getConnection();
            
            if ($db) {
                Response::success(['status' => 'healthy', 'database' => 'connected'], 'API is healthy');
            } else {
                Response::error('Database connection failed', 500);
            }
        } catch (Exception $e) {
            Response::error('Health check failed', 500, $e->getMessage());
        }
        break;
    
    default:
        Response::notFound('Endpoint not found');
}
?>