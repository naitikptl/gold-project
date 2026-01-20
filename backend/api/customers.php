<?php
// File: backend/api/customers.php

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

// Helper functions
function normalizePhoneNumber($phone) {
    // Remove all non-digit characters
    $phone = preg_replace('/\D/', '', $phone);
    // Remove leading country code if present
    if (strlen($phone) > 10 && substr($phone, 0, 2) === '91') {
        $phone = substr($phone, 2);
    }
    return $phone;
}

function sanitizeInput($input) {
    return htmlspecialchars(strip_tags(trim($input)), ENT_QUOTES, 'UTF-8');
}

function validatePhone($phone) {
    // Check if phone is exactly 10 digits
    return preg_match('/^\d{10}$/', $phone);
}

function validateEmail($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

$database = new Database();
$db = $database->getConnection();

$method = $_SERVER['REQUEST_METHOD'];
$endpoint = $_GET['endpoint'] ?? '';

switch ($endpoint) {
    case 'create':
        if ($method === 'POST') {
            createCustomer($db);
        }
        break;
    
    case 'search':
        if ($method === 'GET') {
            searchCustomers($db);
        }
        break;
    
    case 'by-phone':
        if ($method === 'GET') {
            getCustomerByPhone($db);
        }
        break;
    
    case 'shop':
        if ($method === 'GET') {
            getCustomersByShop($db);
        }
        break;
    
    case 'stats':
        if ($method === 'GET') {
            getCustomerStats($db);
        }
        break;
    
    case 'history':
        if ($method === 'GET') {
            getCustomerHistory($db);
        }
        break;
    
    case 'update':
        if ($method === 'PUT') {
            updateCustomer($db);
        }
        break;
    
    case 'recalculate-stats':
        if ($method === 'POST') {
            recalculateAllStats($db);
        }
        break;
    
    default:
        Response::notFound('Endpoint not found');
}

function createCustomer($db) {
    $user = JWT::verify();
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    $shopId = $data['shopId'] ?? 0;
    $phoneNumber = normalizePhoneNumber($data['phoneNumber'] ?? '');
    $fullName = sanitizeInput($data['fullName'] ?? '');
    $email = sanitizeInput($data['email'] ?? '');
    $address = sanitizeInput($data['address'] ?? '');
    
    // Validation
    if (!$shopId || !$phoneNumber || !$fullName) {
        Response::error('Shop ID, phone number, and name are required');
    }
    
    if (!validatePhone($phoneNumber)) {
        Response::error('Invalid phone number');
    }
    
    if ($email && !validateEmail($email)) {
        Response::error('Invalid email address');
    }
    
    // Log for debugging
    error_log("Creating customer - User ID: " . $user['userId'] . ", Shop ID: " . $shopId . ", Phone: " . $phoneNumber);
    
    try {
        // Check if customer already exists
        $stmt = $db->prepare("SELECT id FROM customers WHERE phone = ? AND shop_id = ?");
        $stmt->execute([$phoneNumber, $shopId]);
        
        if ($stmt->rowCount() > 0) {
            Response::error('Customer already exists with this phone number');
            return;
        }
        
        // Create new customer
        $stmt = $db->prepare("
            INSERT INTO customers (shop_id, phone, name, email, address, created_by) 
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        
        $stmt->execute([$shopId, $phoneNumber, $fullName, $email, $address, $user['userId']]);
        
        $customerId = $db->lastInsertId();
        
        error_log("Customer created with ID: " . $customerId);
        
        // Get created customer
        $stmt = $db->prepare("SELECT * FROM customers WHERE id = ?");
        $stmt->execute([$customerId]);
        $customer = $stmt->fetch();
        
        Response::success($customer, 'Customer created successfully');
        
    } catch (PDOException $e) {
        error_log("PDO Error creating customer: " . $e->getMessage());
        Response::error('Failed to create customer', 500, $e->getMessage());
    } catch (Exception $e) {
        error_log("Exception creating customer: " . $e->getMessage());
        Response::error('Failed to create customer', 500, $e->getMessage());
    }
}

function searchCustomers($db) {
    $user = JWT::verify();
    $shopId = $_GET['shopId'] ?? 0;
    $query = sanitizeInput($_GET['query'] ?? '');
    
    if (!$shopId || !$query) {
        Response::error('Shop ID and search query are required');
    }
    
    try {
        $searchTerm = "%{$query}%";
        
        $stmt = $db->prepare("
            SELECT c.*, cs.total_purchases, cs.visit_count, cs.last_purchase_date 
            FROM customers c 
            LEFT JOIN customer_stats cs ON c.id = cs.customer_id 
            WHERE c.shop_id = ? 
            AND (c.full_name LIKE ? OR c.phone_number LIKE ? OR c.email LIKE ?) 
            ORDER BY c.last_visit DESC
        ");
        
        $stmt->execute([$shopId, $searchTerm, $searchTerm, $searchTerm]);
        
        $customers = $stmt->fetchAll();
        
        Response::success($customers, 'Customers found');
        
    } catch (PDOException $e) {
        Response::error('Failed to search customers', 500, $e->getMessage());
    }
}

function getCustomerByPhone($db) {
    try {
        $user = JWT::verify();
        $shopId = $_GET['shopId'] ?? 0;
        $phoneNumber = normalizePhoneNumber($_GET['phoneNumber'] ?? '');
        
        error_log("getCustomerByPhone - ShopId: $shopId, Phone: $phoneNumber");
        
        if (!$shopId || !$phoneNumber) {
            error_log("getCustomerByPhone - Missing required parameters");
            Response::error('Shop ID and phone number are required');
            return;
        }
        
        $stmt = $db->prepare("
            SELECT c.*, cs.total_purchases, cs.total_weight_grams, cs.visit_count, cs.last_purchase_date 
            FROM customers c 
            LEFT JOIN customer_stats cs ON c.id = cs.customer_id 
            WHERE c.shop_id = ? AND c.phone = ?
        ");
        
        $stmt->execute([$shopId, $phoneNumber]);
        
        $customer = $stmt->fetch();
        
        if (!$customer) {
            // Return null data instead of error when customer not found
            error_log("getCustomerByPhone - Customer not found");
            Response::success(null, 'Customer not found');
            return;
        }
        
        error_log("getCustomerByPhone - Customer found: " . ($customer['name'] ?? 'N/A'));
        Response::success($customer, 'Customer found');
        
    } catch (PDOException $e) {
        error_log("getCustomerByPhone - PDO Error: " . $e->getMessage());
        Response::error('Failed to get customer: ' . $e->getMessage(), 500);
    } catch (Exception $e) {
        error_log("getCustomerByPhone - Exception: " . $e->getMessage());
        Response::error('Failed to get customer: ' . $e->getMessage(), 500);
    }
}

function getCustomersByShop($db) {
    $user = JWT::verify();
    $shopId = $_GET['shopId'] ?? 0;
    $limit = (int)($_GET['limit'] ?? 50);
    $offset = (int)($_GET['offset'] ?? 0);
    
    error_log("getCustomersByShop - shopId: $shopId, limit: $limit, offset: $offset");
    
    if (!$shopId) {
        error_log("getCustomersByShop - Error: Shop ID is required");
        Response::error('Shop ID is required');
        return;
    }
    
    // Validate limit and offset to prevent SQL injection
    if ($limit < 1 || $limit > 1000) {
        $limit = 50;
    }
    if ($offset < 0) {
        $offset = 0;
    }
    
    try {
        // Use direct integer values in LIMIT/OFFSET instead of binding
        $stmt = $db->prepare("
            SELECT c.*, cs.total_purchases, cs.total_weight_grams, cs.visit_count, cs.last_purchase_date 
            FROM customers c 
            LEFT JOIN customer_stats cs ON c.id = cs.customer_id 
            WHERE c.shop_id = ? 
            ORDER BY c.created_at DESC 
            LIMIT $limit OFFSET $offset
        ");
        
        $stmt->execute([$shopId]);
        
        $customers = $stmt->fetchAll();
        
        error_log("getCustomersByShop - Found " . count($customers) . " customers");
        
        // Get total count
        $countStmt = $db->prepare("SELECT COUNT(*) as total FROM customers WHERE shop_id = ?");
        $countStmt->execute([$shopId]);
        $total = $countStmt->fetch()['total'];
        
        error_log("getCustomersByShop - Total count: $total");
        
        Response::success([
            'customers' => $customers,
            'total' => $total,
            'limit' => $limit,
            'offset' => $offset
        ], 'Customers retrieved successfully');
        
    } catch (PDOException $e) {
        error_log("getCustomersByShop - PDO Error: " . $e->getMessage());
        Response::error('Failed to get customers', 500, $e->getMessage());
    } catch (Exception $e) {
        error_log("getCustomersByShop - Exception: " . $e->getMessage());
        Response::error('Failed to get customers', 500, $e->getMessage());
    }
}

function getCustomerStats($db) {
    $user = JWT::verify();
    $shopId = $_GET['shopId'] ?? 0;
    $customerId = $_GET['customerId'] ?? 0;
    
    if (!$shopId || !$customerId) {
        Response::error('Shop ID and customer ID are required');
    }
    
    try {
        $stmt = $db->prepare("
            SELECT cs.*, c.full_name, c.phone_number 
            FROM customer_stats cs 
            JOIN customers c ON cs.customer_id = c.id 
            WHERE cs.shop_id = ? AND cs.customer_id = ?
        ");
        
        $stmt->execute([$shopId, $customerId]);
        
        $stats = $stmt->fetch();
        
        if (!$stats) {
            Response::notFound('Customer stats not found');
        }
        
        // Get recent purchases
        $billsStmt = $db->prepare("
            SELECT bill_number, final_amount, bill_date 
            FROM bills 
            WHERE shop_id = ? AND customer_phone = ? 
            ORDER BY bill_date DESC 
            LIMIT 10
        ");
        
        $billsStmt->execute([$shopId, $stats['phone']]);
        $recentPurchases = $billsStmt->fetchAll();
        
        $stats['recent_purchases'] = $recentPurchases;
        
        Response::success($stats, 'Customer stats retrieved successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to get customer stats', 500, $e->getMessage());
    }
}

function getCustomerHistory($db) {
    $user = JWT::verify();
    $shopId = $_GET['shopId'] ?? 0;
    $phoneNumber = normalizePhoneNumber($_GET['phoneNumber'] ?? '');
    
    if (!$shopId || !$phoneNumber) {
        Response::error('Shop ID and phone number are required');
    }
    
    try {
        // Get customer details
        $customerStmt = $db->prepare("
            SELECT c.*, cs.total_purchases, cs.total_weight_grams, cs.visit_count 
            FROM customers c 
            LEFT JOIN customer_stats cs ON c.id = cs.customer_id 
            WHERE c.shop_id = ? AND c.phone_number = ?
        ");
        
        $customerStmt->execute([$shopId, $phoneNumber]);
        $customer = $customerStmt->fetch();
        
        if (!$customer) {
            Response::notFound('Customer not found');
        }
        
        // Get purchase history
        $billsStmt = $db->prepare("
            SELECT b.*, GROUP_CONCAT(
                CONCAT(bi.item_type, ' (', bi.gold_type, ', ', bi.weight_grams, 'g)')
                SEPARATOR ', '
            ) as items_summary
            FROM bills b 
            LEFT JOIN bill_items bi ON b.id = bi.bill_id 
            WHERE b.shop_id = ? AND b.customer_phone = ? 
            GROUP BY b.id 
            ORDER BY b.bill_date DESC
        ");
        
        $billsStmt->execute([$shopId, $phoneNumber]);
        $bills = $billsStmt->fetchAll();
        
        Response::success([
            'customer' => $customer,
            'purchase_history' => $bills
        ], 'Customer history retrieved successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to get customer history', 500, $e->getMessage());
    }
}

function updateCustomer($db) {
    $user = JWT::verify();
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    $customerId = $data['id'] ?? 0;
    $fullName = sanitizeInput($data['fullName'] ?? '');
    $email = sanitizeInput($data['email'] ?? '');
    $address = sanitizeInput($data['address'] ?? '');
    
    if (!$customerId || !$fullName) {
        Response::error('Customer ID and name are required');
    }
    
    if ($email && !validateEmail($email)) {
        Response::error('Invalid email address');
    }
    
    try {
        $stmt = $db->prepare("
            UPDATE customers 
            SET name = ?, email = ?, address = ?, updated_at = CURRENT_TIMESTAMP 
            WHERE id = ?
        ");
        
        $stmt->execute([$fullName, $email, $address, $customerId]);
        
        if ($stmt->rowCount() === 0) {
            Response::notFound('Customer not found');
        }
        
        // Get updated customer
        $stmt = $db->prepare("SELECT * FROM customers WHERE id = ?");
        $stmt->execute([$customerId]);
        $customer = $stmt->fetch();
        
        Response::success($customer, 'Customer updated successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to update customer', 500, $e->getMessage());
    }
}

function recalculateAllStats($db) {
    $user = JWT::verify();
    $shopId = $_GET['shopId'] ?? 0;
    
    if (!$shopId) {
        Response::error('Shop ID is required');
    }
    
    try {
        error_log("Recalculating stats for shop: $shopId");
        
        // Delete existing stats for this shop
        $stmt = $db->prepare("DELETE FROM customer_stats WHERE shop_id = ?");
        $stmt->execute([$shopId]);
        error_log("Deleted existing stats");
        
        // Recalculate stats from bills
        $stmt = $db->prepare("
            INSERT INTO customer_stats (customer_id, shop_id, total_purchases, total_weight_grams, visit_count, last_purchase_date)
            SELECT 
                c.id as customer_id,
                c.shop_id,
                COALESCE(SUM(b.total_amount), 0) as total_purchases,
                COALESCE(SUM(bi.gross_weight), 0) as total_weight_grams,
                COUNT(DISTINCT b.id) as visit_count,
                MAX(b.bill_date) as last_purchase_date
            FROM customers c
            LEFT JOIN bills b ON c.id = b.customer_id AND c.shop_id = b.shop_id
            LEFT JOIN bill_items bi ON b.id = bi.bill_id
            WHERE c.shop_id = ?
            GROUP BY c.id, c.shop_id
        ");
        
        $stmt->execute([$shopId]);
        $affected = $stmt->rowCount();
        
        error_log("Recalculated stats for $affected customers");
        
        Response::success([
            'recalculated' => $affected,
            'shopId' => $shopId
        ], "Successfully recalculated stats for $affected customers");
        
    } catch (PDOException $e) {
        error_log("Error recalculating stats: " . $e->getMessage());
        Response::error('Failed to recalculate stats', 500, $e->getMessage());
    }
}
?>