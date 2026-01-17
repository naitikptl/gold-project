<?php
// File: backend/api/bills.php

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
    case 'create':
        if ($method === 'POST') {
            createBill($db);
        }
        break;
    
    case 'get':
        if ($method === 'GET') {
            getBillById($db);
        }
        break;
    
    case 'shop':
        if ($method === 'GET') {
            getBillsByShop($db);
        }
        break;
    
    case 'customer':
        if ($method === 'GET') {
            getBillsByCustomer($db);
        }
        break;
    
    case 'user':
        if ($method === 'GET') {
            getBillsByUser($db);
        }
        break;
    
    case 'generate-number':
        if ($method === 'GET') {
            generateBillNumber($db);
        }
        break;
    
    default:
        Response::notFound('Endpoint not found');
}

function createBill($db) {
    $user = JWT::verify();
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    // Extract bill data
    $shopId = $data['shopId'] ?? 0;
    $billNumber = Validator::sanitizeInput($data['billNumber'] ?? '');
    $customerPhone = Validator::normalizePhone($data['customerPhone'] ?? '');
    $customerName = Validator::sanitizeInput($data['customerName'] ?? '');
    $customerEmail = Validator::sanitizeInput($data['customerEmail'] ?? '');
    $customerAddress = Validator::sanitizeInput($data['customerAddress'] ?? '');
    $totalAmount = floatval($data['totalAmount'] ?? 0);
    $discount = floatval($data['discount'] ?? 0);
    $finalAmount = floatval($data['finalAmount'] ?? 0);
    $paymentMethod = Validator::sanitizeInput($data['paymentMethod'] ?? 'cash');
    $notes = Validator::sanitizeInput($data['notes'] ?? '');
    $billDate = $data['billDate'] ?? date('Y-m-d');
    $items = $data['items'] ?? [];
    
    // Validation
    if (!$shopId || !$billNumber || !$customerPhone || !$customerName) {
        Response::error('Missing required fields');
    }
    
    if (!Validator::validatePhone($customerPhone)) {
        Response::error('Invalid phone number');
    }
    
    if (empty($items)) {
        Response::error('At least one item is required');
    }
    
    try {
        $db->beginTransaction();
        
        // Check if bill number already exists for this shop
        $stmt = $db->prepare("SELECT id FROM bills WHERE shop_id = ? AND bill_number = ?");
        $stmt->execute([$shopId, $billNumber]);
        
        if ($stmt->rowCount() > 0) {
            Response::error('Bill number already exists');
        }
        
        // Insert bill
        $stmt = $db->prepare("
            INSERT INTO bills (
                shop_id, bill_number, customer_phone, customer_name, customer_email, 
                customer_address, total_amount, discount, final_amount, payment_method, 
                notes, created_by, bill_date
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        
        $stmt->execute([
            $shopId, $billNumber, $customerPhone, $customerName, $customerEmail,
            $customerAddress, $totalAmount, $discount, $finalAmount, $paymentMethod,
            $notes, $user['userId'], $billDate
        ]);
        
        $billId = $db->lastInsertId();
        
        // Insert bill items
        $itemStmt = $db->prepare("
            INSERT INTO bill_items (
                bill_id, item_type, gold_type, weight_grams, rate_per_gram, 
                making_charges, item_amount, description
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ");
        
        foreach ($items as $item) {
            $itemStmt->execute([
                $billId,
                Validator::sanitizeInput($item['itemType'] ?? ''),
                $item['goldType'] ?? '22K',
                floatval($item['weight'] ?? 0),
                floatval($item['ratePerGram'] ?? 0),
                floatval($item['makingCharges'] ?? 0),
                floatval($item['amount'] ?? 0),
                Validator::sanitizeInput($item['description'] ?? '')
            ]);
        }
        
        // Create/update customer
        createOrUpdateCustomer($db, $customerPhone, $customerName, $customerEmail, $customerAddress, $shopId, $user['userId']);
        
        // Update customer stats
        updateCustomerStats($db, $customerPhone, $shopId, $finalAmount, array_sum(array_column($items, 'weight')));
        
        $db->commit();
        
        // Get created bill with items
        $createdBill = getBillWithItems($db, $billId);
        
        Response::success($createdBill, 'Bill created successfully');
        
    } catch (PDOException $e) {
        $db->rollBack();
        Response::error('Failed to create bill', 500, $e->getMessage());
    }
}

function getBillById($db) {
    $user = JWT::verify();
    $billId = $_GET['id'] ?? 0;
    
    if (!$billId) {
        Response::error('Bill ID is required');
    }
    
    try {
        $bill = getBillWithItems($db, $billId);
        
        if (!$bill) {
            Response::notFound('Bill not found');
        }
        
        Response::success($bill, 'Bill retrieved successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to get bill', 500, $e->getMessage());
    }
}

function getBillsByShop($db) {
    $user = JWT::verify();
    $shopId = $_GET['shopId'] ?? 0;
    
    if (!$shopId) {
        Response::error('Shop ID is required');
    }
    
    try {
        $stmt = $db->prepare("
            SELECT b.*, u.full_name as created_by_name 
            FROM bills b 
            LEFT JOIN users u ON b.created_by = u.id 
            WHERE b.shop_id = ? 
            ORDER BY b.created_at DESC
        ");
        $stmt->execute([$shopId]);
        
        $bills = $stmt->fetchAll();
        
        Response::success($bills, 'Bills retrieved successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to get bills', 500, $e->getMessage());
    }
}

function getBillsByCustomer($db) {
    $user = JWT::verify();
    $customerPhone = Validator::normalizePhone($_GET['customerPhone'] ?? '');
    $shopId = $_GET['shopId'] ?? 0;
    
    if (!$customerPhone || !$shopId) {
        Response::error('Customer phone and shop ID are required');
    }
    
    try {
        $stmt = $db->prepare("
            SELECT b.*, u.full_name as created_by_name 
            FROM bills b 
            LEFT JOIN users u ON b.created_by = u.id 
            WHERE b.customer_phone = ? AND b.shop_id = ? 
            ORDER BY b.created_at DESC
        ");
        $stmt->execute([$customerPhone, $shopId]);
        
        $bills = $stmt->fetchAll();
        
        Response::success($bills, 'Customer bills retrieved successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to get customer bills', 500, $e->getMessage());
    }
}

function getBillsByUser($db) {
    $user = JWT::verify();
    
    try {
        $stmt = $db->prepare("
            SELECT b.*, s.shop_name 
            FROM bills b 
            LEFT JOIN shops s ON b.shop_id = s.id 
            WHERE b.created_by = ? 
            ORDER BY b.created_at DESC
        ");
        $stmt->execute([$user['userId']]);
        
        $bills = $stmt->fetchAll();
        
        Response::success($bills, 'User bills retrieved successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to get user bills', 500, $e->getMessage());
    }
}

function generateBillNumber($db) {
    $user = JWT::verify();
    $shopId = $_GET['shopId'] ?? 0;
    
    if (!$shopId) {
        Response::error('Shop ID is required');
    }
    
    try {
        $stmt = $db->prepare("
            SELECT bill_number FROM bills 
            WHERE shop_id = ? 
            ORDER BY id DESC 
            LIMIT 1
        ");
        $stmt->execute([$shopId]);
        
        $lastBill = $stmt->fetch();
        
        if (!$lastBill) {
            $newNumber = 'BILL-001';
        } else {
            $lastNumber = $lastBill['bill_number'];
            if (preg_match('/BILL-(\d+)/', $lastNumber, $matches)) {
                $nextNum = intval($matches[1]) + 1;
                $newNumber = 'BILL-' . str_pad($nextNum, 3, '0', STR_PAD_LEFT);
            } else {
                $newNumber = 'BILL-001';
            }
        }
        
        Response::success(['billNumber' => $newNumber], 'Bill number generated');
        
    } catch (PDOException $e) {
        Response::error('Failed to generate bill number', 500, $e->getMessage());
    }
}

// Helper functions
function getBillWithItems($db, $billId) {
    $stmt = $db->prepare("SELECT * FROM bills WHERE id = ?");
    $stmt->execute([$billId]);
    $bill = $stmt->fetch();
    
    if ($bill) {
        $itemsStmt = $db->prepare("SELECT * FROM bill_items WHERE bill_id = ?");
        $itemsStmt->execute([$billId]);
        $bill['items'] = $itemsStmt->fetchAll();
    }
    
    return $bill;
}

function createOrUpdateCustomer($db, $phone, $name, $email, $address, $shopId, $createdBy) {
    $stmt = $db->prepare("SELECT id FROM customers WHERE phone_number = ? AND shop_id = ?");
    $stmt->execute([$phone, $shopId]);
    
    if ($stmt->rowCount() > 0) {
        // Update existing customer
        $stmt = $db->prepare("
            UPDATE customers 
            SET full_name = ?, email = ?, address = ?, last_visit = CURRENT_TIMESTAMP 
            WHERE phone_number = ? AND shop_id = ?
        ");
        $stmt->execute([$name, $email, $address, $phone, $shopId]);
    } else {
        // Create new customer
        $stmt = $db->prepare("
            INSERT INTO customers (shop_id, phone_number, full_name, email, address, created_by) 
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([$shopId, $phone, $name, $email, $address, $createdBy]);
    }
}

function updateCustomerStats($db, $phone, $shopId, $amount, $weight) {
    $stmt = $db->prepare("SELECT id FROM customers WHERE phone_number = ? AND shop_id = ?");
    $stmt->execute([$phone, $shopId]);
    $customer = $stmt->fetch();
    
    if ($customer) {
        $stmt = $db->prepare("
            INSERT INTO customer_stats (customer_id, shop_id, total_purchases, total_weight_grams, visit_count, last_purchase_date) 
            VALUES (?, ?, ?, ?, 1, CURDATE())
            ON DUPLICATE KEY UPDATE 
            total_purchases = total_purchases + ?, 
            total_weight_grams = total_weight_grams + ?,
            visit_count = visit_count + 1,
            last_purchase_date = CURDATE()
        ");
        $stmt->execute([$customer['id'], $shopId, $amount, $weight, $amount, $weight]);
    }
}
?>