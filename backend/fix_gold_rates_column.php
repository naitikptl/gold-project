<?php
// Script to add missing updated_at column to gold_rates table

require_once __DIR__ . '/config/database.php';

try {
    $database = new Database();
    $db = $database->getConnection();
    
    echo "Checking gold_rates table structure...\n";
    
    // Check if updated_at column exists
    $stmt = $db->query("SHOW COLUMNS FROM gold_rates LIKE 'updated_at'");
    $columnExists = $stmt->fetch();
    
    if (!$columnExists) {
        echo "Adding updated_at column to gold_rates table...\n";
        
        $db->exec("
            ALTER TABLE gold_rates 
            ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            AFTER created_at
        ");
        
        echo "✓ Successfully added updated_at column!\n";
    } else {
        echo "✓ updated_at column already exists!\n";
    }
    
    // Show current table structure
    echo "\nCurrent gold_rates table structure:\n";
    $stmt = $db->query("DESCRIBE gold_rates");
    $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($columns as $column) {
        echo "  - {$column['Field']} ({$column['Type']})\n";
    }
    
    echo "\n✓ Database fix completed successfully!\n";
    
} catch (Exception $e) {
    echo "✗ Error: " . $e->getMessage() . "\n";
    exit(1);
}
