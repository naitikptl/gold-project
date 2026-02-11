<?php
// File: backend/api/shops.php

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
            createShop($db);
        }
        break;
    
    case 'get':
        if ($method === 'GET') {
            getShopById($db);
        }
        break;
    
    case 'details':
        if ($method === 'GET') {
            getShopDetails($db);
        }
        break;
    
    case 'by-owner':
        if ($method === 'GET') {
            getShopByOwner($db);
        }
        break;
    
    case 'user-shops':
        if ($method === 'GET') {
            getUserShops($db);
        }
        break;
    
    case 'update':
        if ($method === 'PUT') {
            updateShop($db);
        }
        break;
    
    case 'join':
        if ($method === 'POST') {
            joinShop($db);
        }
        break;
    
    case 'create-employee-token':
        if ($method === 'POST') {
            createEmployeeToken($db);
        }
        break;
    
    case 'validate-token':
        if ($method === 'GET') {
            validateEmployeeToken($db);
        }
        break;
    
    case 'revoke-token':
        if ($method === 'POST') {
            revokeEmployeeToken($db);
        }
        break;
    
    case 'delete-token':
        if ($method === 'POST') {
            deleteEmployeeToken($db);
        }
        break;
    
    case 'employees':
        if ($method === 'GET') {
            getShopEmployees($db);
        }
        break;
    
    case 'remove-employee':
        if ($method === 'POST') {
            removeEmployee($db);
        }
        break;
    
    case 'delete-employee':
        if ($method === 'POST') {
            deleteEmployee($db);
        }
        break;
    
    case 'activate-employee':
        if ($method === 'POST') {
            activateEmployee($db);
        }
        break;
    
    case 'update-permissions':
        if ($method === 'POST') {
            updateEmployeePermissions($db);
        }
        break;
    
    case 'analytics':
        if ($method === 'GET') {
            getShopAnalytics($db);
        }
        break;
    
    default:
        Response::notFound('Endpoint not found');
}

function createShop($db) {
    $user = JWT::verify();
    $data = json_decode(file_get_contents('php://input'), true);
    
    // Log received data for debugging
    error_log('Received shop data: ' . json_encode($data));
    error_log('User data: ' . json_encode($user));
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    $shopName = Validator::sanitizeInput($data['shopName'] ?? '');
    $shopAddress = Validator::sanitizeInput($data['shopAddress'] ?? '');
    $shopPhone = Validator::normalizePhone($data['shopPhone'] ?? '');
    $shopEmail = Validator::sanitizeInput($data['shopEmail'] ?? '');
    $gstNumber = Validator::sanitizeInput($data['gstNumber'] ?? '');
    $businessType = Validator::sanitizeInput($data['businessType'] ?? 'Gold Shop');
    
    // Log extracted values
    error_log("Shop name: $shopName, Phone: $shopPhone");
    
    // Validation
    if (!$shopName) {
        Response::error('Shop name is required');
    }
    
    if ($shopPhone && !Validator::validatePhone($shopPhone)) {
        Response::error('Invalid phone number');
    }
    
    if ($shopEmail && !Validator::validateEmail($shopEmail)) {
        Response::error('Invalid email address');
    }
    
    try {
        $db->beginTransaction();
        
        // Check if user already owns a shop
        $stmt = $db->prepare("SELECT id FROM shops WHERE owner_id = ?");
        $stmt->execute([$user['userId']]);
        
        if ($stmt->rowCount() > 0) {
            Response::error('User already owns a shop');
        }
        
        // Create new shop - use actual column names from database
        $stmt = $db->prepare("
            INSERT INTO shops (owner_id, name, address, phone, email, gst_number) 
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        
        $stmt->execute([$user['userId'], $shopName, $shopAddress, $shopPhone, $shopEmail, $gstNumber]);
        
        $shopId = $db->lastInsertId();
        
        // Add owner to shop_employees table
        $stmt = $db->prepare("INSERT INTO shop_employees (shop_id, user_id, role) VALUES (?, ?, 'owner')");
        $stmt->execute([$shopId, $user['userId']]);
        
        $db->commit();
        
        // Get created shop
        $stmt = $db->prepare("SELECT * FROM shops WHERE id = ?");
        $stmt->execute([$shopId]);
        $shop = $stmt->fetch();
        
        Response::success($shop, 'Shop created successfully');
        
    } catch (PDOException $e) {
        $db->rollBack();
        error_log('Shop creation error: ' . $e->getMessage());
        error_log('SQL State: ' . $e->getCode());
        Response::error('Failed to create shop: ' . $e->getMessage(), 500, [
            'code' => $e->getCode(),
            'message' => $e->getMessage()
        ]);
    }
}

function getShopById($db) {
    $user = JWT::verify();
    $shopId = $_GET['shopId'] ?? 0;
    
    if (!$shopId) {
        Response::error('Shop ID is required');
    }
    
    try {
        $stmt = $db->prepare("
            SELECT s.*, u.full_name as owner_name, u.email as owner_email 
            FROM shops s 
            JOIN users u ON s.owner_id = u.id 
            WHERE s.id = ?
        ");
        $stmt->execute([$shopId]);
        
        $shop = $stmt->fetch();
        
        if (!$shop) {
            Response::notFound('Shop not found');
        }
        
        Response::success($shop, 'Shop retrieved successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to get shop', 500, $e->getMessage());
    }
}

function getShopDetails($db) {
    $shopId = $_GET['shopId'] ?? 0;
    
    if (!$shopId) {
        Response::error('Shop ID is required');
    }
    
    try {
        $stmt = $db->prepare("
            SELECT s.*, u.full_name as owner_name, u.email as owner_email 
            FROM shops s 
            JOIN users u ON s.owner_id = u.id 
            WHERE s.id = ?
        ");
        $stmt->execute([$shopId]);
        
        $shop = $stmt->fetch();
        
        if (!$shop) {
            Response::notFound('Shop not found');
        }
        
        Response::success($shop, 'Shop details retrieved successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to get shop details', 500, $e->getMessage());
    }
}

function getShopByOwner($db) {
    $user = JWT::verify();
    
    try {
        $stmt = $db->prepare("
            SELECT s.*, u.full_name as owner_name, u.email as owner_email 
            FROM shops s 
            JOIN users u ON s.owner_id = u.id 
            WHERE s.owner_id = ?
        ");
        $stmt->execute([$user['userId']]);
        
        $shop = $stmt->fetch();
        
        if (!$shop) {
            Response::notFound('Shop not found');
        }
        
        Response::success($shop, 'Shop retrieved successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to get shop', 500, $e->getMessage());
    }
}

function getUserShops($db) {
    $user = JWT::verify();
    
    try {
        // Get shops where user is owner
        $stmt = $db->prepare("
            SELECT s.*, 'owner' as role, NULL as permissions, u.full_name as owner_name 
            FROM shops s 
            JOIN users u ON s.owner_id = u.id 
            WHERE s.owner_id = ?
        ");
        $stmt->execute([$user['userId']]);
        
        $ownerShop = $stmt->fetch();
        
        if ($ownerShop) {
            Response::success($ownerShop, 'User shop retrieved successfully');
            return;
        }
        
        // If not owner, check if employee
        $stmt = $db->prepare("
            SELECT s.*, se.role, se.permissions, se.is_active, u.full_name as owner_name
            FROM shops s
            JOIN shop_employees se ON s.id = se.shop_id
            JOIN users u ON s.owner_id = u.id
            WHERE se.user_id = ?
        ");
        $stmt->execute([$user['userId']]);
        
        $employeeShop = $stmt->fetch();
        
        if ($employeeShop) {
            // Check if employee is deactivated
            if ($employeeShop['is_active'] == 0) {
                Response::error('Your access has been deactivated by the shop owner. Please contact them to regain access.', 403);
            }
            
            // Parse permissions JSON if it's a string
            if ($employeeShop['permissions'] && is_string($employeeShop['permissions'])) {
                $employeeShop['permissions'] = json_decode($employeeShop['permissions'], true);
            }
            Response::success($employeeShop, 'User shop retrieved successfully');
        } else {
            // Check if user was an employee but got deleted
            $checkStmt = $db->prepare("SELECT role FROM users WHERE id = ?");
            $checkStmt->execute([$user['userId']]);
            $userRole = $checkStmt->fetch();
            
            if ($userRole && $userRole['role'] === 'employee') {
                Response::error('You have been removed from the shop by the owner. You no longer have access. Please contact your shop owner.', 403);
            }
            
            Response::success(null, 'No shop found for user');
        }
        
    } catch (PDOException $e) {
        Response::error('Failed to get user shops', 500, $e->getMessage());
    }
}

function updateShop($db) {
    $user = JWT::verify();
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    $shopId = $data['shopId'] ?? 0;
    $shopName = Validator::sanitizeInput($data['shopName'] ?? '');
    $shopAddress = Validator::sanitizeInput($data['shopAddress'] ?? '');
    $shopPhone = Validator::normalizePhone($data['shopPhone'] ?? '');
    $shopEmail = Validator::sanitizeInput($data['shopEmail'] ?? '');
    $gstNumber = Validator::sanitizeInput($data['gstNumber'] ?? '');
    $businessType = Validator::sanitizeInput($data['businessType'] ?? 'Gold Shop');
    
    if (!$shopId || !$shopName) {
        Response::error('Shop ID and name are required');
    }
    
    if ($shopPhone && !Validator::validatePhone($shopPhone)) {
        Response::error('Invalid phone number');
    }
    
    if ($shopEmail && !Validator::validateEmail($shopEmail)) {
        Response::error('Invalid email address');
    }
    
    try {
        // Check if user owns the shop
        $stmt = $db->prepare("SELECT id FROM shops WHERE id = ? AND owner_id = ?");
        $stmt->execute([$shopId, $user['userId']]);
        
        if ($stmt->rowCount() === 0) {
            Response::forbidden('You can only update your own shop');
        }
        
        // Update shop
        $stmt = $db->prepare("
            UPDATE shops 
            SET shop_name = ?, shop_address = ?, shop_phone = ?, shop_email = ?, gst_number = ?, business_type = ? 
            WHERE id = ?
        ");
        
        $stmt->execute([$shopName, $shopAddress, $shopPhone, $shopEmail, $gstNumber, $businessType, $shopId]);
        
        // Get updated shop
        $stmt = $db->prepare("SELECT * FROM shops WHERE id = ?");
        $stmt->execute([$shopId]);
        $shop = $stmt->fetch();
        
        Response::success($shop, 'Shop updated successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to update shop', 500, $e->getMessage());
    }
}

function createEmployeeToken($db) {
    $user = JWT::verify();
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    $shopId = $data['shopId'] ?? 0;
    $employeeName = Validator::sanitizeInput($data['employeeName'] ?? '');
    $employeeEmail = Validator::sanitizeInput($data['employeeEmail'] ?? '');
    $permissions = $data['permissions'] ?? [];
    
    if (!$shopId) {
        Response::error('Shop ID is required');
    }
    
    if (!$employeeName) {
        Response::error('Employee name is required');
    }
    
    if (!$employeeEmail || !Validator::validateEmail($employeeEmail)) {
        Response::error('Valid employee email is required');
    }
    
    if (empty($permissions)) {
        Response::error('At least one permission is required');
    }
    
    try {
        // Check if user owns the shop
        $stmt = $db->prepare("SELECT id FROM shops WHERE id = ? AND owner_id = ?");
        $stmt->execute([$shopId, $user['userId']]);
        
        if ($stmt->rowCount() === 0) {
            Response::forbidden('You can only create tokens for your own shop');
        }
        
        // Generate unique token
        $token = bin2hex(random_bytes(16));
        
        // Set expiration (30 days from now)
        $expiresAt = date('Y-m-d H:i:s', strtotime('+30 days'));
        
        // Create employee token with permissions
        $stmt = $db->prepare("
            INSERT INTO employee_tokens (shop_id, token, employee_email, employee_name, permissions, created_by, expires_at) 
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        
        $stmt->execute([$shopId, $token, $employeeEmail, $employeeName, json_encode($permissions), $user['userId'], $expiresAt]);
        
        $tokenId = $db->lastInsertId();
        
        Response::success([
            'id' => $tokenId,
            'token' => $token,
            'employee_name' => $employeeName,
            'employee_email' => $employeeEmail,
            'permissions' => $permissions,
            'expires_at' => $expiresAt
        ], 'Employee token created successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to create employee token', 500, $e->getMessage());
    }
}

function validateEmployeeToken($db) {
    $token = $_GET['token'] ?? '';
    
    if (!$token) {
        Response::error('Token is required');
    }
    
    try {
        $stmt = $db->prepare("
            SELECT et.*, s.name as shop_name 
            FROM employee_tokens et 
            JOIN shops s ON et.shop_id = s.id 
            WHERE et.token = ? AND et.expires_at > NOW()
        ");
        $stmt->execute([$token]);
        
        $tokenData = $stmt->fetch();
        
        if (!$tokenData) {
            Response::notFound('Invalid or expired token');
        }
        
        Response::success($tokenData, 'Token is valid');
        
    } catch (PDOException $e) {
        Response::error('Failed to validate token', 500, $e->getMessage());
    }
}

function revokeEmployeeToken($db) {
    $user = JWT::verify();
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    $tokenId = $data['tokenId'] ?? 0;
    
    if (!$tokenId) {
        Response::error('Token ID is required');
    }
    
    try {
        // Verify user owns this token's shop
        $stmt = $db->prepare("
            SELECT et.id 
            FROM employee_tokens et 
            JOIN shops s ON et.shop_id = s.id 
            WHERE et.id = ? AND s.owner_id = ?
        ");
        $stmt->execute([$tokenId, $user['userId']]);
        
        if (!$stmt->fetch()) {
            Response::error('Access denied or token not found');
        }
        
        // Deactivate the token
        $stmt = $db->prepare("UPDATE employee_tokens SET is_active = FALSE WHERE id = ?");
        $stmt->execute([$tokenId]);
        
        Response::success(null, 'Token revoked successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to revoke token', 500, $e->getMessage());
    }
}

function joinShop($db) {
    $user = JWT::verify();
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    $token = $data['token'] ?? '';
    
    if (!$token) {
        Response::error('Token is required');
    }
    
    try {
        $db->beginTransaction();
        
        // Validate token
        $stmt = $db->prepare("
            SELECT * FROM employee_tokens 
            WHERE token = ? AND is_used = FALSE AND expires_at > NOW()
        ");
        $stmt->execute([$token]);
        
        $tokenData = $stmt->fetch();
        
        if (!$tokenData) {
            Response::error('Invalid or expired token');
        }
        
        // Check if user is already part of this shop
        $stmt = $db->prepare("SELECT id FROM shop_employees WHERE shop_id = ? AND user_id = ?");
        $stmt->execute([$tokenData['shop_id'], $user['userId']]);
        
        if ($stmt->rowCount() > 0) {
            Response::error('You are already part of this shop');
        }
        
        // Get permissions from token
        $permissions = $tokenData['permissions'] ?? '[]';
        
        // Add user to shop as employee with permissions
        $stmt = $db->prepare("INSERT INTO shop_employees (shop_id, user_id, role, permissions) VALUES (?, ?, 'employee', ?)");
        $stmt->execute([$tokenData['shop_id'], $user['userId'], $permissions]);
        
        // Mark token as used
        $stmt = $db->prepare("UPDATE employee_tokens SET is_used = TRUE, used_by = ? WHERE id = ?");
        $stmt->execute([$user['userId'], $tokenData['id']]);
        
        $db->commit();
        
        // Get shop details
        $stmt = $db->prepare("SELECT * FROM shops WHERE id = ?");
        $stmt->execute([$tokenData['shop_id']]);
        $shop = $stmt->fetch();
        
        Response::success($shop, 'Successfully joined shop');
        
    } catch (PDOException $e) {
        $db->rollBack();
        Response::error('Failed to join shop', 500, $e->getMessage());
    }
}

function deleteEmployeeToken($db) {
    $user = JWT::verify();
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    $tokenId = $data['tokenId'] ?? 0;
    $shopId = $data['shopId'] ?? 0;
    
    if (!$tokenId || !$shopId) {
        Response::error('Token ID and Shop ID are required');
    }
    
    try {
        // Verify user owns the shop
        $stmt = $db->prepare("SELECT id FROM shops WHERE id = ? AND owner_id = ?");
        $stmt->execute([$shopId, $user['userId']]);
        
        if ($stmt->rowCount() === 0) {
            Response::forbidden('You can only delete tokens from your own shop');
        }
        
        // Delete the token
        $stmt = $db->prepare("DELETE FROM employee_tokens WHERE id = ? AND shop_id = ?");
        $stmt->execute([$tokenId, $shopId]);
        
        if ($stmt->rowCount() === 0) {
            Response::error('Token not found or already deleted', 404);
        }
        
        Response::success(null, 'Employee token deleted successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to delete token', 500, $e->getMessage());
    }
}

function deleteEmployee($db) {
    $user = JWT::verify();
    $data = json_decode(file_get_contents('php://input'), true);
    
    error_log("deleteEmployee - Request data: " . json_encode($data));
    error_log("deleteEmployee - Owner userId: " . $user['userId']);
    
    if (!$data) {
        error_log("deleteEmployee - Invalid JSON data");
        Response::error('Invalid JSON data');
    }
    
    $userId = $data['userId'] ?? 0;
    $shopId = $data['shopId'] ?? 0;
    
    error_log("deleteEmployee - userId: $userId, shopId: $shopId");
    
    if (!$userId || !$shopId) {
        error_log("deleteEmployee - Missing userId or shopId");
        Response::error('User ID and Shop ID are required');
    }
    
    try {
        // Verify user owns the shop
        $stmt = $db->prepare("SELECT id FROM shops WHERE id = ? AND owner_id = ?");
        $stmt->execute([$shopId, $user['userId']]);
        
        if ($stmt->rowCount() === 0) {
            error_log("deleteEmployee - User does not own shop $shopId");
            Response::forbidden('You can only delete employees from your own shop');
        }
        
        error_log("deleteEmployee - Owner verified, attempting to delete employee");
        
        // Check if employee exists before deleting
        $checkStmt = $db->prepare("SELECT user_id FROM shop_employees WHERE user_id = ? AND shop_id = ?");
        $checkStmt->execute([$userId, $shopId]);
        
        if ($checkStmt->rowCount() === 0) {
            error_log("deleteEmployee - Employee not found in shop_employees table");
            Response::error('Employee not found or already deleted', 404);
        }
        
        // Permanently delete the employee from shop_employees table
        $stmt = $db->prepare("DELETE FROM shop_employees WHERE user_id = ? AND shop_id = ?");
        $stmt->execute([$userId, $shopId]);
        
        $deletedRows = $stmt->rowCount();
        error_log("deleteEmployee - Deleted $deletedRows row(s) from shop_employees");
        
        if ($deletedRows === 0) {
            error_log("deleteEmployee - No rows deleted");
            Response::error('Failed to delete employee', 500);
        }
        
        error_log("deleteEmployee - Employee successfully deleted");
        Response::success(null, 'Employee permanently deleted from shop');
        
    } catch (PDOException $e) {
        error_log("deleteEmployee - PDO Error: " . $e->getMessage());
        Response::error('Failed to delete employee', 500, $e->getMessage());
    }
}

function getShopEmployees($db) {
    $user = JWT::verify();
    $shopId = $_GET['shopId'] ?? 0;
    
    if (!$shopId) {
        Response::error('Shop ID is required');
    }
    
    try {
        // Check if user is owner of the shop
        $stmt = $db->prepare("SELECT id FROM shops WHERE id = ? AND owner_id = ?");
        $stmt->execute([$shopId, $user['userId']]);
        
        if ($stmt->rowCount() === 0) {
            Response::forbidden('You can only view employees of your own shop');
        }
        
        // Get employees from shop_employees table (excluding the owner)
        $stmt = $db->prepare("
            SELECT 
                u.id as user_id,
                u.full_name, 
                u.email, 
                u.phone_number, 
                se.role, 
                se.joined_at,
                se.is_active,
                se.permissions,
                CASE 
                    WHEN se.is_active = 1 THEN 'active'
                    ELSE 'inactive'
                END as status
            FROM shop_employees se 
            JOIN users u ON se.user_id = u.id 
            JOIN shops s ON se.shop_id = s.id
            WHERE se.shop_id = ? 
            AND u.id != s.owner_id
            ORDER BY se.is_active DESC, se.joined_at DESC
        ");
        $stmt->execute([$shopId]);
        
        $employees = $stmt->fetchAll();
        
        // Get pending tokens (not yet used)
        $stmt = $db->prepare("
            SELECT 
                et.id,
                et.employee_name as full_name,
                et.employee_email as email,
                NULL as phone_number,
                'employee' as role,
                et.created_at as joined_at,
                CASE 
                    WHEN et.is_used = TRUE THEN 'used'
                    WHEN et.expires_at < NOW() THEN 'expired'
                    ELSE 'pending'
                END as status,
                et.token,
                et.expires_at
            FROM employee_tokens et
            WHERE et.shop_id = ?
            ORDER BY et.created_at DESC
        ");
        $stmt->execute([$shopId]);
        
        $tokens = $stmt->fetchAll();
        
        Response::success([
            'employees' => $employees,
            'tokens' => $tokens
        ], 'Shop employees retrieved successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to get shop employees', 500, $e->getMessage());
    }
}

function getShopAnalytics($db) {
    $user = JWT::verify();
    $shopId = $_GET['shopId'] ?? 0;
    
    error_log("getShopAnalytics - START - shopId: $shopId, userId: " . $user['userId']);
    
    if (!$shopId) {
        Response::error('Shop ID is required');
        return;
    }
    
    try {
        // Verify user has access to this shop
        $stmt = $db->prepare("
            SELECT id FROM shops 
            WHERE id = ? AND owner_id = ?
        ");
        $stmt->execute([$shopId, $user['userId']]);
        
        if (!$stmt->fetch()) {
            error_log("getShopAnalytics - Access denied for shopId: $shopId");
            Response::error('Access denied or shop not found');
            return;
        }
        
        // Get basic shop analytics
        $analytics = [];
        
        // Total bills count
        $stmt = $db->prepare("SELECT COUNT(*) as count FROM bills WHERE shop_id = ?");
        $stmt->execute([$shopId]);
        $totalBills = $stmt->fetchColumn();
        error_log("getShopAnalytics - Total bills: $totalBills");
        
        // Total customers count (using customers table)
        $stmt = $db->prepare("SELECT COUNT(*) as count FROM customers WHERE shop_id = ?");
        $stmt->execute([$shopId]);
        $totalCustomers = $stmt->fetchColumn();
        error_log("getShopAnalytics - Total customers: $totalCustomers");
        
        // Total revenue
        $stmt = $db->prepare("SELECT COALESCE(SUM(total_amount), 0) as revenue FROM bills WHERE shop_id = ?");
        $stmt->execute([$shopId]);
        $totalRevenue = $stmt->fetchColumn();
        error_log("getShopAnalytics - Total revenue: $totalRevenue");
        
        // Total gold weight sold
        $stmt = $db->prepare("
            SELECT COALESCE(SUM(bi.gross_weight), 0) as weight 
            FROM bill_items bi 
            JOIN bills b ON bi.bill_id = b.id 
            WHERE b.shop_id = ?
        ");
        $stmt->execute([$shopId]);
        $totalWeight = $stmt->fetchColumn();
        error_log("getShopAnalytics - Total weight: $totalWeight");
        
        // Get recent bills (last 10)
        $stmt = $db->prepare("
            SELECT b.*, c.name as customerName, c.phone as customerPhone
            FROM bills b
            LEFT JOIN customers c ON b.customer_id = c.id
            WHERE b.shop_id = ?
            ORDER BY b.created_at DESC
            LIMIT 10
        ");
        $stmt->execute([$shopId]);
        $bills = $stmt->fetchAll();
        
        // Format recent bills for frontend
        $recentBills = [];
        foreach ($bills as $bill) {
            $recentBills[] = [
                'id' => $bill['id'],
                'billNumber' => $bill['bill_number'],
                'customerName' => $bill['customerName'] ?? 'N/A',
                'customerPhone' => $bill['customerPhone'] ?? '',
                'totalPrice' => floatval($bill['total_amount'] ?? 0),
                'totalAmount' => floatval($bill['total_amount'] ?? 0),
                'date' => $bill['created_at'],
                'createdAt' => $bill['created_at'],
                'billDate' => $bill['bill_date']
            ];
        }
        
        error_log("getShopAnalytics - Recent bills count: " . count($recentBills));
        
        // Format response with camelCase keys
        $response = [
            'totalBills' => intval($totalBills),
            'totalCustomers' => intval($totalCustomers),
            'totalRevenue' => floatval($totalRevenue),
            'totalWeight' => floatval($totalWeight),
            'recentBills' => $recentBills,
            'topCustomers' => []
        ];
        
        error_log("getShopAnalytics - SUCCESS - Returning analytics: " . json_encode($response));
        
        Response::success($response, 'Shop analytics retrieved successfully');
        
    } catch (PDOException $e) {
        error_log("getShopAnalytics - PDO Error: " . $e->getMessage());
        Response::error('Failed to get shop analytics: ' . $e->getMessage(), 500);
    } catch (Exception $e) {
        error_log("getShopAnalytics - Exception: " . $e->getMessage());
        Response::error('Failed to get shop analytics: ' . $e->getMessage(), 500);
    }
}

function removeEmployee($db) {
    $user = JWT::verify();
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    $shopId = $data['shopId'] ?? 0;
    $userId = $data['userId'] ?? 0;
    
    if (!$shopId || !$userId) {
        Response::error('Shop ID and User ID are required');
    }
    
    try {
        // Check if user owns the shop
        $stmt = $db->prepare("SELECT id FROM shops WHERE id = ? AND owner_id = ?");
        $stmt->execute([$shopId, $user['userId']]);
        
        if ($stmt->rowCount() === 0) {
            Response::forbidden('You can only remove employees from your own shop');
        }
        
        // Deactivate employee (set is_active to 0)
        $stmt = $db->prepare("UPDATE shop_employees SET is_active = 0 WHERE shop_id = ? AND user_id = ?");
        $stmt->execute([$shopId, $userId]);
        
        if ($stmt->rowCount() > 0) {
            Response::success(null, 'Employee deactivated successfully');
        } else {
            Response::error('Employee not found in this shop');
        }
        
    } catch (PDOException $e) {
        Response::error('Failed to remove employee', 500, $e->getMessage());
    }
}

function activateEmployee($db) {
    $user = JWT::verify();
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    $shopId = $data['shopId'] ?? 0;
    $userId = $data['userId'] ?? 0;
    
    if (!$shopId || !$userId) {
        Response::error('Shop ID and User ID are required');
    }
    
    try {
        // Check if user owns the shop
        $stmt = $db->prepare("SELECT id FROM shops WHERE id = ? AND owner_id = ?");
        $stmt->execute([$shopId, $user['userId']]);
        
        if ($stmt->rowCount() === 0) {
            Response::forbidden('You can only activate employees in your own shop');
        }
        
        // Activate employee (set is_active to 1)
        $stmt = $db->prepare("UPDATE shop_employees SET is_active = 1 WHERE shop_id = ? AND user_id = ?");
        $stmt->execute([$shopId, $userId]);
        
        if ($stmt->rowCount() > 0) {
            Response::success(null, 'Employee activated successfully');
        } else {
            Response::error('Employee not found in this shop');
        }
        
    } catch (PDOException $e) {
        Response::error('Failed to activate employee', 500, $e->getMessage());
    }
}

function updateEmployeePermissions($db) {
    $user = JWT::verify();
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    $shopId = $data['shopId'] ?? 0;
    $userId = $data['userId'] ?? 0;
    $permissions = $data['permissions'] ?? [];
    
    if (!$shopId || !$userId) {
        Response::error('Shop ID and User ID are required');
    }
    
    try {
        // Check if user owns the shop
        $stmt = $db->prepare("SELECT id FROM shops WHERE id = ? AND owner_id = ?");
        $stmt->execute([$shopId, $user['userId']]);
        
        if ($stmt->rowCount() === 0) {
            Response::forbidden('You can only update permissions in your own shop');
        }
        
        // Update employee permissions
        $permissionsJson = json_encode($permissions);
        $stmt = $db->prepare("UPDATE shop_employees SET permissions = ? WHERE shop_id = ? AND user_id = ?");
        $stmt->execute([$permissionsJson, $shopId, $userId]);
        
        if ($stmt->rowCount() > 0) {
            Response::success(['permissions' => $permissions], 'Permissions updated successfully');
        } else {
            Response::error('Employee not found in this shop');
        }
        
    } catch (PDOException $e) {
        Response::error('Failed to update permissions', 500, $e->getMessage());
    }
}
?>