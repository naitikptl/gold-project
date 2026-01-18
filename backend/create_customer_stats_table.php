<?php
require_once 'config/database.php';

$database = new Database();
$db = $database->getConnection();

try {
    $sql = "CREATE TABLE IF NOT EXISTS customer_stats (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_id INT NOT NULL,
        shop_id INT NOT NULL,
        total_purchases DECIMAL(10, 2) DEFAULT 0,
        total_weight_grams DECIMAL(10, 3) DEFAULT 0,
        visit_count INT DEFAULT 0,
        last_purchase_date DATE,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
        FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
        UNIQUE KEY unique_customer_shop_stats (customer_id, shop_id)
    )";
    
    $db->exec($sql);
    echo "✅ customer_stats table created successfully!\n";
    
} catch (PDOException $e) {
    echo "❌ Error creating table: " . $e->getMessage() . "\n";
}
