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
    
    error_log("Creating bill - Data: " . json_encode($data));
    
    // Extract bill data
    $shopId = $data['shopId'] ?? 0;
    $billNumber = sanitizeInput($data['billNumber'] ?? '');
    $customerPhone = normalizePhoneNumber($data['customerPhone'] ?? '');
    $customerName = sanitizeInput($data['customerName'] ?? '');
    $totalAmount = floatval($data['totalPrice'] ?? 0);
    $paymentMethod = sanitizeInput($data['paymentMethod'] ?? 'cash');
    $notes = sanitizeInput($data['notes'] ?? '');
    
    // Convert date to Y-m-d format (remove time and timezone)
    $dateString = $data['date'] ?? date('Y-m-d');
    if (strpos($dateString, 'T') !== false) {
        // Extract just the date part if it's an ISO datetime string
        $billDate = substr($dateString, 0, 10);
    } else {
        $billDate = $dateString;
    }
    
    $items = $data['items'] ?? [];
    
    // Validation
    if (!$shopId || !$billNumber || !$customerPhone) {
        Response::error('Missing required fields: shopId, billNumber, or customerPhone');
    }
    
    if (!validatePhone($customerPhone)) {
        Response::error('Invalid phone number');
    }
    
    if (empty($items)) {
        Response::error('At least one item is required');
    }
    
    error_log("Bill validation passed - ShopId: $shopId, Bill: $billNumber, Phone: $customerPhone");
    
    try {
        $db->beginTransaction();
        
        // Get or verify customer exists
        $stmt = $db->prepare("SELECT id FROM customers WHERE phone = ? AND shop_id = ?");
        $stmt->execute([$customerPhone, $shopId]);
        $customer = $stmt->fetch();
        
        if (!$customer) {
            // Create customer if doesn't exist
            $stmt = $db->prepare("INSERT INTO customers (shop_id, phone, name, created_by) VALUES (?, ?, ?, ?)");
            $stmt->execute([$shopId, $customerPhone, $customerName, $user['userId']]);
            $customerId = $db->lastInsertId();
            error_log("Created new customer with ID: $customerId");
        } else {
            $customerId = $customer['id'];
            error_log("Using existing customer ID: $customerId");
        }
        
        // Check if bill number already exists for this shop
        $stmt = $db->prepare("SELECT id FROM bills WHERE shop_id = ? AND bill_number = ?");
        $stmt->execute([$shopId, $billNumber]);
        
        if ($stmt->rowCount() > 0) {
            $db->rollBack();
            Response::error('Bill number already exists');
        }
        
        // Insert bill with correct column names
        $stmt = $db->prepare("
            INSERT INTO bills (
                shop_id, bill_number, customer_id, total_amount, subtotal, gst_rate,
                gst_amount, making_charges, payment_method, notes, created_by, bill_date
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        
        $subtotal = floatval($data['subtotal'] ?? $totalAmount);
        $gstRate = floatval($data['gstSettings']['rate'] ?? 0);
        $gstAmount = floatval($data['gstAmount'] ?? 0);
        $makingCharges = floatval($data['makingCharges'] ?? 0);
        
        $stmt->execute([
            $shopId, $billNumber, $customerId, $totalAmount, $subtotal, $gstRate,
            $gstAmount, $makingCharges, $paymentMethod, $notes, $user['userId'], $billDate
        ]);
        
        $billId = $db->lastInsertId();
        
        error_log("Bill inserted with ID: $billId");
        
        // Insert bill items with correct column names
        $itemStmt = $db->prepare("
            INSERT INTO bill_items (
                bill_id, item_name, purity, gross_weight, net_weight, rate_per_gram, 
                making_charges, total_amount
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ");
        
        foreach ($items as $item) {
            $weight = floatval($item['weight'] ?? 0);
            $itemStmt->execute([
                $billId,
                sanitizeInput($item['itemName'] ?? ''),
                $item['purity'] ?? '22K',
                $weight,
                $weight, // net_weight same as gross_weight
                floatval($item['pricePerGram'] ?? 0),
                floatval($item['makingCharges'] ?? 0),
                floatval($item['total'] ?? 0)
            ]);
        }
        
        error_log("Bill items inserted successfully");
        
        // Calculate total weight from items
        $totalWeight = 0;
        foreach ($items as $item) {
            $totalWeight += floatval($item['weight'] ?? 0);
        }
        
        // Update customer stats
        updateCustomerStats($db, $customerPhone, $shopId, $totalAmount, $totalWeight);
        
        error_log("Customer stats updated successfully");
        
        $db->commit();
        
        error_log("Bill created successfully with ID: " . $billId);
        
        // Get created bill with items
        $createdBill = getBillWithItems($db, $billId);
        
        Response::success($createdBill, 'Bill created successfully');
        
    } catch (PDOException $e) {
        $db->rollBack();
        error_log("PDO Error creating bill: " . $e->getMessage());
        Response::error('Failed to create bill', 500, $e->getMessage());
    } catch (Exception $e) {
        $db->rollBack();
        error_log("Exception creating bill: " . $e->getMessage());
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
            SELECT b.*, 
                   b.total_amount as totalPrice,
                   b.bill_number as billNumber,
                   b.bill_date as date,
                   u.full_name as created_by_name,
                   c.name as customerName,
                   c.phone as customerPhone,
                   c.address as customerAddress,
                   COUNT(bi.id) as itemCount,
                   COALESCE(SUM(bi.gross_weight), 0) as totalWeight
            FROM bills b 
            LEFT JOIN users u ON b.created_by = u.id 
            LEFT JOIN customers c ON b.customer_id = c.id
            LEFT JOIN bill_items bi ON b.id = bi.bill_id
            WHERE b.shop_id = ? 
            GROUP BY b.id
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
    try {
        $user = JWT::verify();
        $customerPhone = normalizePhoneNumber($_GET['customerPhone'] ?? '');
        $shopId = $_GET['shopId'] ?? 0;
        
        error_log("getBillsByCustomer - START - customerPhone: $customerPhone, shopId: $shopId");
        
        if (!$customerPhone || !$shopId) {
            error_log("getBillsByCustomer - Missing required parameters");
            Response::error('Customer phone and shop ID are required');
            return;
        }
        
        // First get customer ID from phone
        $stmt = $db->prepare("SELECT id FROM customers WHERE phone = ? AND shop_id = ?");
        $stmt->execute([$customerPhone, $shopId]);
        $customer = $stmt->fetch();
        
        error_log("getBillsByCustomer - Customer lookup result: " . ($customer ? "Found ID: " . $customer['id'] : "Not found"));
        
        if (!$customer) {
            error_log("getBillsByCustomer - No customer found, returning empty array");
            Response::success([], 'No bills found for this customer');
            return;
        }
        
        $customerId = $customer['id'];
        
        // Get bills for this customer
        $stmt = $db->prepare("
            SELECT b.*, u.full_name as created_by_name 
            FROM bills b 
            LEFT JOIN users u ON b.created_by = u.id 
            WHERE b.customer_id = ? AND b.shop_id = ? 
            ORDER BY b.created_at DESC
        ");
        $stmt->execute([$customerId, $shopId]);
        
        $bills = $stmt->fetchAll();
        
        error_log("getBillsByCustomer - Found " . count($bills) . " bills");
        
        // Add items to each bill
        $billsWithItems = [];
        foreach ($bills as $bill) {
            $itemsStmt = $db->prepare("SELECT * FROM bill_items WHERE bill_id = ?");
            $itemsStmt->execute([$bill['id']]);
            $items = $itemsStmt->fetchAll();
            
            error_log("getBillsByCustomer - Bill ID " . $bill['id'] . " has " . count($items) . " items");
            
            // Format items for frontend
            $formattedItems = [];
            foreach ($items as $item) {
                $formattedItems[] = [
                    'itemName' => $item['item_name'] ?? '',
                    'purity' => $item['purity'] ?? '22K',
                    'weight' => floatval($item['gross_weight'] ?? 0),
                    'grossWeight' => floatval($item['gross_weight'] ?? 0),
                    'netWeight' => floatval($item['net_weight'] ?? 0),
                    'pricePerGram' => floatval($item['rate_per_gram'] ?? 0),
                    'makingCharges' => floatval($item['making_charges'] ?? 0),
                    'total' => floatval($item['total_amount'] ?? 0)
                ];
            }
            $bill['items'] = $formattedItems;
            $billsWithItems[] = $bill;
        }
        
        error_log("getBillsByCustomer - SUCCESS - Returning " . count($billsWithItems) . " bills with items");
        
        Response::success($billsWithItems, 'Customer bills retrieved successfully');
        
    } catch (PDOException $e) {
        error_log("getBillsByCustomer - PDO Error: " . $e->getMessage());
        error_log("getBillsByCustomer - Stack trace: " . $e->getTraceAsString());
        Response::error('Failed to get customer bills: ' . $e->getMessage(), 500);
    } catch (Exception $e) {
        error_log("getBillsByCustomer - Exception: " . $e->getMessage());
        error_log("getBillsByCustomer - Stack trace: " . $e->getTraceAsString());
        Response::error('Failed to get customer bills: ' . $e->getMessage(), 500);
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
    // Get bill with customer and shop details
    $stmt = $db->prepare("
        SELECT b.*, 
               c.name as customerName, 
               c.phone as customerPhone, 
               c.email as customerEmail,
               c.address as customerAddress,
               s.name as shopName,
               s.address as shopAddress,
               s.phone as shopPhone,
               s.gst_number as shopGstin
        FROM bills b
        LEFT JOIN customers c ON b.customer_id = c.id
        LEFT JOIN shops s ON b.shop_id = s.id
        WHERE b.id = ?
    ");
    $stmt->execute([$billId]);
    $bill = $stmt->fetch();
    
    if ($bill) {
        // Get bill items
        $itemsStmt = $db->prepare("SELECT * FROM bill_items WHERE bill_id = ?");
        $itemsStmt->execute([$billId]);
        $items = $itemsStmt->fetchAll();
        
        // Format items for frontend (map database column names to expected frontend names)
        $formattedItems = [];
        $totalWeight = 0;
        foreach ($items as $item) {
            $weight = floatval($item['gross_weight'] ?? 0);
            $totalWeight += $weight;
            
            $formattedItems[] = [
                'name' => $item['item_name'] ?? '',
                'itemName' => $item['item_name'] ?? '',
                'purity' => $item['purity'] ?? '22K',
                'weight' => $weight,
                'grossWeight' => $weight,
                'netWeight' => floatval($item['net_weight'] ?? 0),
                'pricePerGram' => floatval($item['rate_per_gram'] ?? 0),
                'ratePerGram' => floatval($item['rate_per_gram'] ?? 0),
                'makingCharges' => floatval($item['making_charges'] ?? 0),
                'totalPrice' => floatval($item['total_amount'] ?? 0),
                'total' => floatval($item['total_amount'] ?? 0)
            ];
        }
        
        $bill['items'] = $formattedItems;
        $bill['goldItems'] = $formattedItems; // Also provide as goldItems for compatibility
        $bill['totalWeight'] = $totalWeight;
        
        // Format bill fields for frontend
        $bill['billNumber'] = $bill['bill_number'] ?? '';
        $bill['totalPrice'] = floatval($bill['total_amount'] ?? 0);
        $bill['subtotal'] = floatval($bill['subtotal'] ?? 0);
        $bill['gstRate'] = floatval($bill['gst_rate'] ?? 0);
        $bill['gstAmount'] = floatval($bill['gst_amount'] ?? 0);
        $bill['makingCharges'] = floatval($bill['making_charges'] ?? 0);
        $bill['date'] = $bill['bill_date'] ?? $bill['created_at'] ?? '';
        $bill['createdAt'] = $bill['created_at'] ?? '';
        
        error_log("getBillWithItems - Bill ID: $billId, Items count: " . count($formattedItems) . ", Total weight: $totalWeight");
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
    $stmt = $db->prepare("SELECT id FROM customers WHERE phone = ? AND shop_id = ?");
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