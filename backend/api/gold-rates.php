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
    case 'get':
        if ($method === 'GET') {
            getTodayGoldRates($db);
        }
        break;
    
    case 'update':
        if ($method === 'POST') {
            updateGoldRates($db);
        }
        break;
    
    case 'history':
        if ($method === 'GET') {
            getGoldRateHistory($db);
        }
        break;
    
    case 'changes':
        if ($method === 'GET') {
            getGoldRateChanges($db);
        }
        break;
    
    default:
        Response::notFound('Endpoint not found');
}

// Get today's gold rates for a shop
function getTodayGoldRates($db) {
    $shopId = $_GET['shopId'] ?? 0;
    
    if (!$shopId) {
        Response::error('Shop ID is required');
    }
    
    try {
        $today = date('Y-m-d');
        
        // Try to get today's rates
        $stmt = $db->prepare("
            SELECT * FROM gold_rates 
            WHERE shop_id = ? AND rate_date = ?
            ORDER BY updated_at DESC
            LIMIT 1
        ");
        $stmt->execute([$shopId, $today]);
        $rates = $stmt->fetch();
        
        if ($rates) {
            Response::success([
                'id' => $rates['id'],
                'shopId' => $rates['shop_id'],
                'rates' => [
                    '24K' => floatval($rates['rate_24k']),
                    '22K' => floatval($rates['rate_22k']),
                    '18K' => floatval($rates['rate_18k']),
                    '14K' => floatval($rates['rate_14k'])
                ],
                'date' => $rates['rate_date'],
                'updatedBy' => $rates['updated_by'],
                'updatedAt' => $rates['updated_at']
            ], 'Gold rates retrieved successfully');
        } else {
            // No rates for today, get latest rates
            $stmt = $db->prepare("
                SELECT * FROM gold_rates 
                WHERE shop_id = ?
                ORDER BY rate_date DESC, updated_at DESC
                LIMIT 1
            ");
            $stmt->execute([$shopId]);
            $latestRates = $stmt->fetch();
            
            if ($latestRates) {
                Response::success([
                    'id' => $latestRates['id'],
                    'shopId' => $latestRates['shop_id'],
                    'rates' => [
                        '24K' => floatval($latestRates['rate_24k']),
                        '22K' => floatval($latestRates['rate_22k']),
                        '18K' => floatval($latestRates['rate_18k']),
                        '14K' => floatval($latestRates['rate_14k'])
                    ],
                    'date' => $latestRates['rate_date'],
                    'updatedBy' => $latestRates['updated_by'],
                    'updatedAt' => $latestRates['updated_at'],
                    'isOld' => true
                ], 'Latest gold rates retrieved (not updated today)');
            } else {
                // No rates at all, return default rates
                Response::success([
                    'shopId' => $shopId,
                    'rates' => [
                        '24K' => 6500,
                        '22K' => 6000,
                        '18K' => 4900,
                        '14K' => 3800
                    ],
                    'date' => $today,
                    'isDefault' => true
                ], 'No rates found, returning default rates');
            }
        }
    } catch (PDOException $e) {
        Response::error('Failed to get gold rates', 500, $e->getMessage());
    }
}

// Update gold rates (owner only)
function updateGoldRates($db) {
    $user = JWT::verify();
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    $shopId = $data['shopId'] ?? 0;
    $rate24k = floatval($data['rate24k'] ?? 0);
    $rate22k = floatval($data['rate22k'] ?? 0);
    $rate18k = floatval($data['rate18k'] ?? 0);
    $rate14k = floatval($data['rate14k'] ?? 0);
    $rateDate = $data['rateDate'] ?? date('Y-m-d');
    
    // Validation
    if (!$shopId) {
        Response::error('Shop ID is required');
    }
    
    if ($rate24k <= 0 || $rate22k <= 0 || $rate18k <= 0 || $rate14k <= 0) {
        Response::error('All gold rates must be greater than 0');
    }
    
    try {
        // Verify user owns this shop
        $stmt = $db->prepare("SELECT owner_id FROM shops WHERE id = ?");
        $stmt->execute([$shopId]);
        $shop = $stmt->fetch();
        
        if (!$shop || $shop['owner_id'] != $user['userId']) {
            Response::forbidden('Only shop owner can update gold rates');
        }
        
        // Check if rates already exist for this date
        $stmt = $db->prepare("
            SELECT id, rate_24k, rate_22k, rate_18k, rate_14k FROM gold_rates 
            WHERE shop_id = ? AND rate_date = ?
        ");
        $stmt->execute([$shopId, $rateDate]);
        $existing = $stmt->fetch();
        
        if ($existing) {
            // Store previous rates in history table
            $stmt = $db->prepare("
                INSERT INTO gold_rates_history 
                (shop_id, rate_24k, rate_22k, rate_18k, rate_14k, updated_by, rate_date, change_type, 
                 previous_24k, previous_22k, previous_18k, previous_14k)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'updated', ?, ?, ?, ?)
            ");
            $stmt->execute([
                $shopId, $rate24k, $rate22k, $rate18k, $rate14k, $user['userId'], $rateDate,
                $existing['rate_24k'], $existing['rate_22k'], $existing['rate_18k'], $existing['rate_14k']
            ]);
            
            // Update existing rates
            $stmt = $db->prepare("
                UPDATE gold_rates 
                SET rate_24k = ?, rate_22k = ?, rate_18k = ?, rate_14k = ?, updated_by = ?
                WHERE id = ?
            ");
            $stmt->execute([$rate24k, $rate22k, $rate18k, $rate14k, $user['userId'], $existing['id']]);
            
            $message = 'Gold rates updated successfully';
            $rateId = $existing['id'];
        } else {
            // Insert new rates
            $stmt = $db->prepare("
                INSERT INTO gold_rates (shop_id, rate_24k, rate_22k, rate_18k, rate_14k, updated_by, rate_date)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([$shopId, $rate24k, $rate22k, $rate18k, $rate14k, $user['userId'], $rateDate]);
            
            $rateId = $db->lastInsertId();
            
            // Store in history as first creation
            $stmt = $db->prepare("
                INSERT INTO gold_rates_history 
                (shop_id, rate_24k, rate_22k, rate_18k, rate_14k, updated_by, rate_date, change_type)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'created')
            ");
            $stmt->execute([$shopId, $rate24k, $rate22k, $rate18k, $rate14k, $user['userId'], $rateDate]);
            
            $message = 'Gold rates created successfully';
        }
        
        Response::success([
            'id' => $rateId,
            'shopId' => $shopId,
            'rates' => [
                '24K' => $rate24k,
                '22K' => $rate22k,
                '18K' => $rate18k,
                '14K' => $rate14k
            ],
            'date' => $rateDate
        ], $message);
        
    } catch (PDOException $e) {
        Response::error('Failed to update gold rates', 500, $e->getMessage());
    }
}

// Get gold rate history for a shop
function getGoldRateHistory($db) {
    $user = JWT::verify();
    $shopId = $_GET['shopId'] ?? 0;
    $limit = intval($_GET['limit'] ?? 30);
    
    if (!$shopId) {
        Response::error('Shop ID is required');
    }
    
    try {
        // Verify user has access to this shop
        $stmt = $db->prepare("
            SELECT s.id 
            FROM shops s 
            LEFT JOIN shop_employees se ON s.id = se.shop_id AND se.user_id = ? AND se.is_active = 1
            WHERE s.id = ? AND (s.owner_id = ? OR se.user_id IS NOT NULL)
        ");
        $stmt->execute([$user['userId'], $shopId, $user['userId']]);
        
        if ($stmt->rowCount() === 0) {
            Response::forbidden('You do not have access to this shop');
        }
        
        // Get rate history
        $stmt = $db->prepare("
            SELECT 
                gr.*,
                u.full_name as updated_by_name
            FROM gold_rates gr
            LEFT JOIN users u ON gr.updated_by = u.id
            WHERE gr.shop_id = ?
            ORDER BY gr.rate_date DESC, gr.updated_at DESC
            LIMIT ?
        ");
        $stmt->execute([$shopId, $limit]);
        $history = $stmt->fetchAll();
        
        $formattedHistory = array_map(function($rate) {
            return [
                'id' => $rate['id'],
                'rates' => [
                    '24K' => floatval($rate['rate_24k']),
                    '22K' => floatval($rate['rate_22k']),
                    '18K' => floatval($rate['rate_18k']),
                    '14K' => floatval($rate['rate_14k'])
                ],
                'date' => $rate['rate_date'],
                'updatedBy' => $rate['updated_by_name'],
                'updatedAt' => $rate['updated_at']
            ];
        }, $history);
        
        Response::success($formattedHistory, 'Gold rate history retrieved successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to get gold rate history', 500, $e->getMessage());
    }
}

// Get all gold rate changes from history table
function getGoldRateChanges($db) {
    $user = JWT::verify();
    $shopId = $_GET['shopId'] ?? 0;
    $limit = intval($_GET['limit'] ?? 50);
    
    if (!$shopId) {
        Response::error('Shop ID is required');
    }
    
    try {
        // Verify user has access to this shop
        $stmt = $db->prepare("
            SELECT s.id 
            FROM shops s 
            LEFT JOIN shop_employees se ON s.id = se.shop_id AND se.user_id = ?
            WHERE s.id = ? AND (s.owner_id = ? OR se.user_id IS NOT NULL)
        ");
        $stmt->execute([$user['userId'], $shopId, $user['userId']]);
        
        if ($stmt->rowCount() === 0) {
            Response::forbidden('You do not have access to this shop');
        }
        
        // Get all rate changes from history table
        $stmt = $db->prepare("
            SELECT 
                grh.*,
                u.full_name as updated_by_name
            FROM gold_rates_history grh
            LEFT JOIN users u ON grh.updated_by = u.id
            WHERE grh.shop_id = ?
            ORDER BY grh.created_at DESC
            LIMIT ?
        ");
        $stmt->execute([$shopId, $limit]);
        $changes = $stmt->fetchAll();
        
        $formattedChanges = array_map(function($change) {
            $result = [
                'id' => $change['id'],
                'changeType' => $change['change_type'],
                'rates' => [
                    '24K' => floatval($change['rate_24k']),
                    '22K' => floatval($change['rate_22k']),
                    '18K' => floatval($change['rate_18k']),
                    '14K' => floatval($change['rate_14k'])
                ],
                'date' => $change['rate_date'],
                'updatedBy' => $change['updated_by_name'],
                'changedAt' => $change['created_at']
            ];
            
            // Include previous rates if it was an update
            if ($change['change_type'] === 'updated') {
                $result['previousRates'] = [
                    '24K' => floatval($change['previous_24k']),
                    '22K' => floatval($change['previous_22k']),
                    '18K' => floatval($change['previous_18k']),
                    '14K' => floatval($change['previous_14k'])
                ];
            }
            
            return $result;
        }, $changes);
        
        Response::success($formattedChanges, 'Gold rate changes retrieved successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to get gold rate changes', 500, $e->getMessage());
    }
}
?>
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