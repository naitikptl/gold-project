<?php
// Test database connection
require_once __DIR__ . '/config/database.php';

echo "Testing database connection...\n";

try {
    $database = new Database();
    $db = $database->getConnection();
    
    echo "✓ Database connection successful!\n\n";
    
    // Test shops table exists
    $stmt = $db->query("SHOW TABLES LIKE 'shops'");
    if ($stmt->rowCount() > 0) {
        echo "✓ Shops table exists\n";
        
        // Show shops table structure
        $stmt = $db->query("DESCRIBE shops");
        echo "\nShops table structure:\n";
        while ($row = $stmt->fetch()) {
            echo "  - {$row['Field']} ({$row['Type']})\n";
        }
    }
    
    // Test users table
    $stmt = $db->query("SHOW TABLES LIKE 'users'");
    if ($stmt->rowCount() > 0) {
        echo "\n✓ Users table exists\n";
        
        // Show users table structure
        $stmt = $db->query("DESCRIBE users");
        echo "\nUsers table structure:\n";
        while ($row = $stmt->fetch()) {
            echo "  - {$row['Field']} ({$row['Type']})\n";
        }
    }
    
    // Count existing shops
    $stmt = $db->query("SELECT COUNT(*) as count FROM shops");
    $result = $stmt->fetch();
    echo "\nTotal shops in database: {$result['count']}\n";
    
    // Count existing users
    $stmt = $db->query("SELECT COUNT(*) as count FROM users");
    $result = $stmt->fetch();
    echo "Total users in database: {$result['count']}\n";
    
} catch (Exception $e) {
    echo "✗ Error: " . $e->getMessage() . "\n";
    exit(1);
}
