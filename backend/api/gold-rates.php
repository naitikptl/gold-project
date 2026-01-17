<?php
// File: backend/api/gold-rates.php

// Set CORS headers
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, ['http://localhost:5173', 'http://localhost:5174', 'http://127.0.0.1:5173', 'http://127.0.0.1:5174'])) {
    header('Access-Control-Allow-Origin: ' . $origin);
} else {
    header('Access-Control-Allow-Origin: http://localhost:5174');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/jwt.php';

$database = new Database();
$db = $database->getConnection();

$method = $_SERVER['REQUEST_METHOD'];
$endpoint = $_GET['endpoint'] ?? '';

switch ($endpoint) {
    case 'save':
        if ($method === 'POST') {
            saveGoldRates($db);
        }
        break;
    
    case 'get':
        if ($method === 'GET') {
            getGoldRates($db);
        }
        break;
    
    case 'today':
        if ($method === 'GET') {
            getTodayRates($db);
        }
        break;
    
    case 'history':
        if ($method === 'GET') {
            getRatesHistory($db);
        }
        break;
    
    case 'default':
        if ($method === 'GET') {
            getDefaultRates();
        }
        break;
    
    default:
        Response::notFound('Endpoint not found');
}

function saveGoldRates($db) {
    $user = JWT::verify();
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    $shopId = $data['shopId'] ?? 0;
    $rates = $data['rates'] ?? [];
    $rateDate = $data['rateDate'] ?? date('Y-m-d');
    
    // Validation
    if (!$shopId) {
        Response::error('Shop ID is required');
    }
    
    if (empty($rates)) {
        Response::error('Gold rates are required');
    }
    
    // Validate rate structure
    $requiredRates = ['24K', '22K', '18K', '14K'];
    foreach ($requiredRates as $rateType) {
        if (!isset($rates[$rateType]) || !is_numeric($rates[$rateType]) || $rates[$rateType] <= 0) {
            Response::error("Invalid rate for {$rateType}");
        }
    }
    
    try {
        // Check if user is owner or employee of the shop
        $stmt = $db->prepare("SELECT id FROM shop_users WHERE shop_id = ? AND user_id = ?");
        $stmt->execute([$shopId, $user['userId']]);
        
        if ($stmt->rowCount() === 0) {
            Response::forbidden('You are not authorized to update rates for this shop');
        }
        
        // Insert or update rates for the date
        $stmt = $db->prepare("
            INSERT INTO gold_rates (shop_id, rate_24k, rate_22k, rate_18k, rate_14k, updated_by, rate_date) 
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE 
            rate_24k = VALUES(rate_24k),
            rate_22k = VALUES(rate_22k),
            rate_18k = VALUES(rate_18k),
            rate_14k = VALUES(rate_14k),
            updated_by = VALUES(updated_by),
            updated_at = CURRENT_TIMESTAMP
        ");
        
        $stmt->execute([
            $shopId,
            $rates['24K'],
            $rates['22K'],
            $rates['18K'],
            $rates['14K'],
            $user['userId'],
            $rateDate
        ]);
        
        // Get saved rates
        $stmt = $db->prepare("
            SELECT gr.*, u.full_name as updated_by_name 
            FROM gold_rates gr 
            JOIN users u ON gr.updated_by = u.id 
            WHERE gr.shop_id = ? AND gr.rate_date = ?
        ");
        $stmt->execute([$shopId, $rateDate]);
        
        $savedRates = $stmt->fetch();
        
        Response::success($savedRates, 'Gold rates saved successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to save gold rates', 500, $e->getMessage());
    }
}

function getGoldRates($db) {
    $user = JWT::verify();
    $shopId = $_GET['shopId'] ?? 0;
    $rateDate = $_GET['rateDate'] ?? date('Y-m-d');
    
    if (!$shopId) {
        Response::error('Shop ID is required');
    }
    
    try {
        $stmt = $db->prepare("
            SELECT gr.*, u.full_name as updated_by_name 
            FROM gold_rates gr 
            LEFT JOIN users u ON gr.updated_by = u.id 
            WHERE gr.shop_id = ? AND gr.rate_date = ?
        ");
        $stmt->execute([$shopId, $rateDate]);
        
        $rates = $stmt->fetch();
        
        if (!$rates) {
            // Return default rates if no rates found for the date
            $defaultRates = [
                'shop_id' => $shopId,
                'rate_24k' => 6800,
                'rate_22k' => 6232,
                'rate_18k' => 5800,
                'rate_14k' => 3978,
                'rate_date' => $rateDate,
                'is_default' => true
            ];
            
            Response::success($defaultRates, 'Default gold rates returned');
        } else {
            Response::success($rates, 'Gold rates retrieved successfully');
        }
        
    } catch (PDOException $e) {
        Response::error('Failed to get gold rates', 500, $e->getMessage());
    }
}

function getTodayRates($db) {
    $user = JWT::verify();
    $shopId = $_GET['shopId'] ?? 0;
    
    if (!$shopId) {
        Response::error('Shop ID is required');
    }
    
    try {
        $today = date('Y-m-d');
        
        $stmt = $db->prepare("
            SELECT gr.*, u.full_name as updated_by_name 
            FROM gold_rates gr 
            LEFT JOIN users u ON gr.updated_by = u.id 
            WHERE gr.shop_id = ? AND gr.rate_date = ?
        ");
        $stmt->execute([$shopId, $today]);
        
        $rates = $stmt->fetch();
        
        if (!$rates) {
            // Return default rates if no rates found for today
            $defaultRates = [
                'shop_id' => $shopId,
                'rate_24k' => 6800,
                'rate_22k' => 6232,
                'rate_18k' => 5800,
                'rate_14k' => 3978,
                'rate_date' => $today,
                'is_default' => true
            ];
            
            Response::success($defaultRates, 'Default gold rates for today');
        } else {
            Response::success($rates, "Today's gold rates retrieved successfully");
        }
        
    } catch (PDOException $e) {
        Response::error('Failed to get today\'s gold rates', 500, $e->getMessage());
    }
}

function getRatesHistory($db) {
    $user = JWT::verify();
    $shopId = $_GET['shopId'] ?? 0;
    $limit = $_GET['limit'] ?? 30;
    $offset = $_GET['offset'] ?? 0;
    
    if (!$shopId) {
        Response::error('Shop ID is required');
    }
    
    try {
        $stmt = $db->prepare("
            SELECT gr.*, u.full_name as updated_by_name 
            FROM gold_rates gr 
            LEFT JOIN users u ON gr.updated_by = u.id 
            WHERE gr.shop_id = ? 
            ORDER BY gr.rate_date DESC 
            LIMIT ? OFFSET ?
        ");
        $stmt->execute([$shopId, $limit, $offset]);
        
        $rates = $stmt->fetchAll();
        
        // Get total count
        $countStmt = $db->prepare("SELECT COUNT(*) as total FROM gold_rates WHERE shop_id = ?");
        $countStmt->execute([$shopId]);
        $total = $countStmt->fetch()['total'];
        
        Response::success([
            'rates' => $rates,
            'total' => $total,
            'limit' => $limit,
            'offset' => $offset
        ], 'Rates history retrieved successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to get rates history', 500, $e->getMessage());
    }
}

function getDefaultRates() {
    $defaultRates = [
        '24K' => 6800,
        '22K' => 6232,
        '18K' => 5800,
        '14K' => 3978
    ];
    
    Response::success($defaultRates, 'Default gold rates');
}
?>