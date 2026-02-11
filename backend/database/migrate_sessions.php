<?php
// File: backend/database/migrate_sessions.php
// Migration script to create sessions table

require_once __DIR__ . '/../config/database.php';

echo "Creating sessions table...\n\n";

try {
    $database = new Database();
    $db = $database->getConnection();
    
    // Read SQL file
    $sql = file_get_contents(__DIR__ . '/create_sessions_table.sql');
    
    // Execute SQL
    $db->exec($sql);
    
    echo "✓ Sessions table created successfully!\n\n";
    echo "Database session storage is now ready to use.\n";
    echo "Sessions will be stored in the 'sessions' table with:\n";
    echo "  - Session ID and data\n";
    echo "  - User ID for tracking\n";
    echo "  - IP address and user agent for security\n";
    echo "  - Last activity timestamp for cleanup\n\n";
    
} catch (PDOException $e) {
    echo "✗ Error creating sessions table: " . $e->getMessage() . "\n";
    exit(1);
}
