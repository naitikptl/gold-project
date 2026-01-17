<?php
// File: backend/utils/response.php

class Response {
    public static function success($data = null, $message = "Success", $code = 200) {
        http_response_code($code);
        echo json_encode([
            'success' => true,
            'message' => $message,
            'data' => $data,
            'timestamp' => date('Y-m-d H:i:s')
        ]);
        exit;
    }

    public static function error($message = "Error", $code = 400, $details = null) {
        http_response_code($code);
        echo json_encode([
            'success' => false,
            'message' => $message,
            'error' => $details,
            'timestamp' => date('Y-m-d H:i:s')
        ]);
        exit;
    }

    public static function unauthorized($message = "Unauthorized") {
        self::error($message, 401);
    }

    public static function notFound($message = "Not found") {
        self::error($message, 404);
    }

    public static function forbidden($message = "Forbidden") {
        self::error($message, 403);
    }
}

class Validator {
    public static function validateEmail($email) {
        return filter_var($email, FILTER_VALIDATE_EMAIL);
    }

    public static function validatePhone($phone) {
        // Indian phone number validation
        $phone = preg_replace('/\D/', '', $phone);
        
        // Remove country code if present
        if (strlen($phone) == 12 && substr($phone, 0, 2) == '91') {
            $phone = substr($phone, 2);
        }
        
        // Remove leading zero
        if (strlen($phone) == 11 && substr($phone, 0, 1) == '0') {
            $phone = substr($phone, 1);
        }
        
        // Check if valid Indian mobile number
        return strlen($phone) == 10 && in_array(substr($phone, 0, 1), ['6', '7', '8', '9']);
    }

    public static function normalizePhone($phone) {
        $phone = preg_replace('/\D/', '', $phone);
        
        if (strlen($phone) == 12 && substr($phone, 0, 2) == '91') {
            $phone = substr($phone, 2);
        }
        
        if (strlen($phone) == 11 && substr($phone, 0, 1) == '0') {
            $phone = substr($phone, 1);
        }
        
        return $phone;
    }

    public static function sanitizeInput($input) {
        return htmlspecialchars(strip_tags(trim($input)));
    }
}
?>