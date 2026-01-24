<?php
// File: backend/api/auth.php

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
header('Access-Control-Max-Age: 86400'); // Cache preflight for 24 hours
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
    case 'register':
        if ($method === 'POST') {
            register($db);
        }
        break;
    
    case 'login':
        if ($method === 'POST') {
            login($db);
        }
        break;
    
    case 'verify-token':
        if ($method === 'GET') {
            verifyToken();
        }
        break;
    
    case 'profile':
        if ($method === 'GET') {
            getProfile($db);
        }
        break;
    
    case 'check-user':
        if ($method === 'GET') {
            checkUserExists($db);
        }
        break;
    
    case 'employee-login':
        if ($method === 'POST') {
            employeeLoginWithToken($db);
        }
        break;
    
    case 'employee-register':
        if ($method === 'POST') {
            employeeRegisterWithToken($db);
        }
        break;
    
    case 'refresh-token':
        if ($method === 'POST') {
            refreshToken($db);
        }
        break;
    
    default:
        Response::notFound('Endpoint not found');
}

function register($db) {
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    $email = Validator::sanitizeInput($data['email'] ?? '');
    $phoneNumber = Validator::normalizePhone($data['phoneNumber'] ?? '');
    $password = $data['password'] ?? '';
    $fullName = Validator::sanitizeInput($data['fullName'] ?? '');
    $role = Validator::sanitizeInput($data['role'] ?? 'employee');
    
    // Validation
    if (!$email || !Validator::validateEmail($email)) {
        Response::error('Valid email is required');
    }
    
    // Use placeholder if no phone provided (for employees)
    if (!$phoneNumber || $phoneNumber === '0000000000') {
        $phoneNumber = '9999999999'; // Valid placeholder
    }
    
    // Validate phone only if it's not the placeholder
    if ($phoneNumber !== '9999999999' && !Validator::validatePhone($phoneNumber)) {
        Response::error('Invalid phone number format');
    }
    
    // Phone is required for shop owners but optional for employees
    if ($role === 'shop_owner' && $phoneNumber === '9999999999') {
        Response::error('Valid phone number is required for shop owners');
    }
    
    if (strlen($password) < 6) {
        Response::error('Password must be at least 6 characters');
    }
    
    if (!$fullName) {
        Response::error('Full name is required');
    }

    // Validate role
    if (!in_array($role, ['admin', 'shop_owner', 'employee'])) {
        $role = 'employee'; // Default to employee if invalid role
    }
    
    try {
        // Check if user already exists
        $stmt = $db->prepare("SELECT id FROM users WHERE email = ?");
        $stmt->execute([$email]);
        
        if ($stmt->rowCount() > 0) {
            Response::error('User already exists with this email or phone number');
        }
        
        // Create new user
        $passwordHash = password_hash($password, PASSWORD_DEFAULT);
        
        $stmt = $db->prepare("
            INSERT INTO users (email, phone_number, password_hash, full_name, role, is_verified) 
            VALUES (?, ?, ?, ?, ?, TRUE)
        ");
        
        $stmt->execute([$email, $phoneNumber, $passwordHash, $fullName, $role]);
        
        $userId = $db->lastInsertId();
        
        // Generate JWT token
        $token = JWT::encode([
            'userId' => $userId,
            'email' => $email,
            'phoneNumber' => $phoneNumber
        ]);
        
        // Get user details
        $stmt = $db->prepare("SELECT id, email, phone_number, full_name, role, created_at FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        $user = $stmt->fetch();
        
        Response::success([
            'token' => $token,
            'user' => $user
        ], 'User registered successfully');
        
    } catch (PDOException $e) {
        Response::error('Registration failed', 500, $e->getMessage());
    }
}

function login($db) {
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    $email = Validator::sanitizeInput($data['email'] ?? '');
    $password = $data['password'] ?? '';
    
    if (!$email || !$password) {
        Response::error('Email and password are required');
    }
    
    try {
        // Find user by email or phone
        $stmt = $db->prepare("SELECT * FROM users WHERE email = ? OR phone_number = ?");
        $stmt->execute([$email, $email]);
        
        $user = $stmt->fetch();
        
        if (!$user || !password_verify($password, $user['password_hash'])) {
            Response::error('Invalid credentials');
        }
        
        // Check if employee has been removed from all shops
        if ($user['role'] === 'employee') {
            $shopCheckStmt = $db->prepare("SELECT COUNT(*) as shop_count FROM shop_employees WHERE user_id = ?");
            $shopCheckStmt->execute([$user['id']]);
            $shopCount = $shopCheckStmt->fetch()['shop_count'];
            
            if ($shopCount === 0) {
                Response::error('Your access has been revoked. You are no longer associated with any shop. Please contact your shop owner.', 403);
            }
        }
        
        // Generate JWT token
        $token = JWT::encode([
            'userId' => $user['id'],
            'email' => $user['email'],
            'phoneNumber' => $user['phone_number']
        ]);
        
        // Remove password hash from response
        unset($user['password_hash']);
        
        Response::success([
            'token' => $token,
            'user' => $user
        ], 'Login successful');
        
    } catch (PDOException $e) {
        Response::error('Login failed', 500, $e->getMessage());
    }
}

function verifyToken() {
    $user = JWT::verify();
    Response::success($user, 'Token is valid');
}

function getProfile($db) {
    $user = JWT::verify();
    
    try {
        $stmt = $db->prepare("SELECT id, email, phone_number, full_name, role, is_verified, created_at FROM users WHERE id = ?");
        $stmt->execute([$user['userId']]);
        
        $userDetails = $stmt->fetch();
        
        if (!$userDetails) {
            Response::notFound('User not found');
        }
        
        Response::success($userDetails, 'Profile retrieved successfully');
        
    } catch (PDOException $e) {
        Response::error('Failed to get profile', 500, $e->getMessage());
    }
}

function checkUserExists($db) {
    $email = $_GET['email'] ?? '';
    
    if (!$email) {
        Response::error('Email is required');
    }
    
    try {
        $stmt = $db->prepare("SELECT id, email, full_name FROM users WHERE email = ?");
        $stmt->execute([$email]);
        
        $user = $stmt->fetch();
        
        if ($user) {
            Response::success([
                'exists' => true,
                'user' => $user
            ], 'User exists');
        } else {
            Response::success([
                'exists' => false
            ], 'User does not exist');
        }
        
    } catch (PDOException $e) {
        Response::error('Failed to check user', 500, $e->getMessage());
    }
}

function employeeLoginWithToken($db) {
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    $email = Validator::sanitizeInput($data['email'] ?? '');
    $token = $data['token'] ?? '';
    
    if (!$email || !Validator::validateEmail($email)) {
        Response::error('Valid email is required');
    }
    
    if (!$token) {
        Response::error('Token is required');
    }
    
    try {
        // Validate token - check if it's valid and not expired
        $stmt = $db->prepare("
            SELECT et.*, s.id as shop_id, s.name as shop_name, s.owner_id
            FROM employee_tokens et 
            JOIN shops s ON et.shop_id = s.id 
            WHERE et.token = ? AND et.employee_email = ? AND et.expires_at > NOW()
        ");
        $stmt->execute([$token, $email]);
        
        $tokenData = $stmt->fetch();
        
        if (!$tokenData) {
            Response::error('Invalid token or email, or token has expired');
        }
        
        // Check if user exists
        $stmt = $db->prepare("SELECT * FROM users WHERE email = ?");
        $stmt->execute([$email]);
        $user = $stmt->fetch();
        
        if (!$user) {
            // Create new user account
            $password = bin2hex(random_bytes(16)); // Generate secure random password
            $passwordHash = password_hash($password, PASSWORD_DEFAULT);
            
            $stmt = $db->prepare("
                INSERT INTO users (email, password_hash, phone_number, full_name, role) 
                VALUES (?, ?, ?, ?, 'employee')
            ");
            
            $stmt->execute([
                $email,
                $passwordHash,
                null, // NULL for phone if not provided
                $tokenData['employee_name'] ?? explode('@', $email)[0]
            ]);
            
            $userId = $db->lastInsertId();
            
            // Get the newly created user
            $stmt = $db->prepare("SELECT * FROM users WHERE id = ?");
            $stmt->execute([$userId]);
            $user = $stmt->fetch();
            
            // Add employee to shop
            $stmt = $db->prepare("
                INSERT INTO shop_employees (shop_id, user_id, role, joined_at) 
                VALUES (?, ?, 'employee', NOW())
            ");
            $stmt->execute([$tokenData['shop_id'], $userId]);
            
            // Mark token as used (but still allow reuse)
            $stmt = $db->prepare("
                UPDATE employee_tokens 
                SET is_used = TRUE, used_by = ?, last_used_at = NOW() 
                WHERE id = ?
            ");
            $stmt->execute([$userId, $tokenData['id']]);
        } else {
            // User exists - check if they're already in the shop
            $stmt = $db->prepare("
                SELECT * FROM shop_employees 
                WHERE shop_id = ? AND user_id = ?
            ");
            $stmt->execute([$tokenData['shop_id'], $user['id']]);
            $shopEmployee = $stmt->fetch();
            
            if (!$shopEmployee) {
                // Add existing user to shop
                $stmt = $db->prepare("
                    INSERT INTO shop_employees (shop_id, user_id, role, joined_at) 
                    VALUES (?, ?, 'employee', NOW())
                ");
                $stmt->execute([$tokenData['shop_id'], $user['id']]);
            }
            
            // Update last used timestamp
            $stmt = $db->prepare("
                UPDATE employee_tokens 
                SET last_used_at = NOW() 
                WHERE id = ?
            ");
            $stmt->execute([$tokenData['id']]);
        }
        
        // Generate JWT token
        $jwtToken = JWT::encode([
            'userId' => $user['id'],
            'email' => $user['email'],
            'phoneNumber' => $user['phone_number']
        ]);
        
        // Remove password hash from response
        unset($user['password_hash']);
        
        Response::success([
            'token' => $jwtToken,
            'user' => $user,
            'shop' => [
                'id' => $tokenData['shop_id'],
                'name' => $tokenData['shop_name']
            ]
        ], 'Employee login successful');
        
    } catch (PDOException $e) {
        Response::error('Login failed', 500, $e->getMessage());
    }
}

function employeeRegisterWithToken($db) {
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        Response::error('Invalid JSON data');
    }
    
    $email = Validator::sanitizeInput($data['email'] ?? '');
    $token = $data['token'] ?? '';
    $password = $data['password'] ?? '';
    $fullName = Validator::sanitizeInput($data['fullName'] ?? '');
    $phoneNumber = Validator::normalizePhone($data['phoneNumber'] ?? '');
    
    // Validation
    if (!$email || !Validator::validateEmail($email)) {
        Response::error('Valid email is required');
    }
    
    if (!$token) {
        Response::error('Token is required');
    }
    
    if (strlen($password) < 6) {
        Response::error('Password must be at least 6 characters');
    }
    
    if (!$fullName) {
        Response::error('Full name is required');
    }
    
    // Validate phone only if provided
    if ($phoneNumber && !Validator::validatePhone($phoneNumber)) {
        Response::error('Invalid phone number format');
    }
    
    // Set to NULL if not provided
    if (!$phoneNumber) {
        $phoneNumber = null;
    }
    
    try {
        // Validate token - check if it's valid and not expired
        $stmt = $db->prepare("
            SELECT et.*, s.id as shop_id, s.name as shop_name, s.owner_id
            FROM employee_tokens et 
            JOIN shops s ON et.shop_id = s.id 
            WHERE et.token = ? AND et.employee_email = ? AND et.expires_at > NOW()
        ");
        $stmt->execute([$token, $email]);
        
        $tokenData = $stmt->fetch();
        
        if (!$tokenData) {
            Response::error('Invalid token or email, or token has expired');
        }
        
        // Check if user already exists
        $stmt = $db->prepare("SELECT id FROM users WHERE email = ?");
        $stmt->execute([$email]);
        
        if ($stmt->fetch()) {
            Response::error('An account with this email already exists. Please login instead.');
        }
        
        // Create new user account with complete data
        $passwordHash = password_hash($password, PASSWORD_DEFAULT);
        
        $stmt = $db->prepare("
            INSERT INTO users (email, password_hash, phone_number, full_name, role) 
            VALUES (?, ?, ?, ?, 'employee')
        ");
        
        $stmt->execute([
            $email,
            $passwordHash,
            $phoneNumber, // NULL if not provided
            $fullName
        ]);
        
        $userId = $db->lastInsertId();
        
        // Add employee to shop
        $stmt = $db->prepare("
            INSERT INTO shop_employees (shop_id, user_id, role, joined_at) 
            VALUES (?, ?, 'employee', NOW())
        ");
        $stmt->execute([$tokenData['shop_id'], $userId]);
        
        // Mark token as used
        $stmt = $db->prepare("
            UPDATE employee_tokens 
            SET is_used = TRUE, used_by = ?, last_used_at = NOW() 
            WHERE id = ?
        ");
        $stmt->execute([$userId, $tokenData['id']]);
        
        // Get the newly created user
        $stmt = $db->prepare("SELECT id, email, phone_number, full_name, role, is_verified, created_at FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        $user = $stmt->fetch();
        
        Response::success([
            'user' => $user,
            'shop' => [
                'id' => $tokenData['shop_id'],
                'name' => $tokenData['shop_name']
            ]
        ], 'Employee registration successful');
        
    } catch (PDOException $e) {
        Response::error('Registration failed', 500, $e->getMessage());
    }
}
?>
function refreshToken($db) {
    $user = JWT::verify();
    
    try {
        // Get fresh user data
        $stmt = $db->prepare("SELECT id, email, phone_number, full_name, role, is_verified, created_at FROM users WHERE id = ?");
        $stmt->execute([$user['userId']]);
        $userData = $stmt->fetch();
        
        if (!$userData) {
            Response::error('User not found', 404);
        }
        
        // Generate new token
        $newToken = JWT::encode([
            'userId' => $userData['id'],
            'email' => $userData['email'],
            'role' => $userData['role']
        ]);
        
        Response::success([
            'token' => $newToken,
            'user' => $userData
        ], 'Token refreshed successfully');
        
    } catch (PDOException $e) {
        Response::error('Token refresh failed', 500, $e->getMessage());
    }
}
