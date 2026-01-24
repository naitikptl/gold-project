<?php
// Migration script to add GST fields to bills table

require_once __DIR__ . '/../config/database.php';

$database = new Database();
$db = $database->getConnection();

try {
    // Check if columns already exist
    $stmt = $db->query("SHOW COLUMNS FROM bills LIKE 'gst_amount'");
    if ($stmt->rowCount() > 0) {
        echo "GST fields already exist in bills table\n";
        exit(0);
    }
    
    // Add GST fields
    $db->exec("ALTER TABLE bills
        ADD COLUMN subtotal DECIMAL(10, 2) DEFAULT 0 AFTER total_amount,
        ADD COLUMN gst_rate DECIMAL(5, 2) DEFAULT 0 AFTER subtotal,
        ADD COLUMN gst_amount DECIMAL(10, 2) DEFAULT 0 AFTER gst_rate,
        ADD COLUMN making_charges DECIMAL(10, 2) DEFAULT 0 AFTER gst_amount");
    
    echo "GST fields added successfully to bills table\n";
    
} catch (PDOException $e) {
    echo "Error: " . $e->getMessage() . "\n";
    exit(1);
}
?>
