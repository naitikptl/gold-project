 <?php
// File: backend/config/database.php

class Database {
    private $conn;
    private $host;
    private $db_name;
    private $username;
    private $password;
    private $port;
    private $charset;
    
    public function __construct() {
        // Load environment variables
        $this->loadEnvVariables();
        
        // Set database configuration from .env or defaults
        $this->host = $_ENV['DB_HOST'] ?? 'localhost';
        $this->port = $_ENV['DB_PORT'] ?? '3306';
        $this->db_name = $_ENV['DB_NAME'] ?? 'gold_shop_db';
        $this->username = $_ENV['DB_USERNAME'] ?? 'root';
        $this->password = $_ENV['DB_PASSWORD'] ?? '';
        $this->charset = $_ENV['DB_CHARSET'] ?? 'utf8mb4';
    }
    
    private function loadEnvVariables() {
        $envFile = __DIR__ . '/../../.env';
        if (file_exists($envFile)) {
            $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
            foreach ($lines as $line) {
                if (strpos($line, '#') === 0 || strpos($line, '=') === false) {
                    continue; // Skip comments and invalid lines
                }
                list($key, $value) = explode('=', $line, 2);
                $key = trim($key);
                $value = trim($value, " \t\n\r\0\x0B\"'");
                $_ENV[$key] = $value;
                putenv("$key=$value");
            }
        }
    }

    public function getConnection() {
        $this->conn = null;

        try {
            // Create database if it doesn't exist
            $this->createDatabaseIfNotExists();
            
            // Connect to the specific database
            $dsn = "mysql:host={$this->host};port={$this->port};dbname={$this->db_name};charset={$this->charset}";
            
            $this->conn = new PDO($dsn, $this->username, $this->password, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES {$this->charset}"
            ]);
            
            // Create tables if they don't exist
            $this->createTables();
            
        } catch(PDOException $exception) {
            error_log("Database connection error: " . $exception->getMessage());
            throw new Exception("Database connection failed: " . $exception->getMessage());
        }

        return $this->conn;
    }
    
    private function createDatabaseIfNotExists() {
        try {
            // Connect without specifying database to create it
            $dsn = "mysql:host={$this->host};port={$this->port};charset={$this->charset}";
            $tempConn = new PDO($dsn, $this->username, $this->password, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION
            ]);
            
            // Create database if it doesn't exist
            $tempConn->exec("CREATE DATABASE IF NOT EXISTS `{$this->db_name}` CHARACTER SET {$this->charset} COLLATE {$this->charset}_unicode_ci");
            
        } catch(PDOException $e) {
            error_log("Database creation error: " . $e->getMessage());
            // Continue anyway - maybe database already exists
        }
    }
    
    private function createTables() {
        $sql = "
        -- Users table
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            email VARCHAR(255) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            phone_number VARCHAR(20),
            full_name VARCHAR(255) NOT NULL,
            role ENUM('admin', 'shop_owner', 'employee') DEFAULT 'employee',
            is_verified BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB;

        -- Shops table
        CREATE TABLE IF NOT EXISTS shops (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            address TEXT,
            phone VARCHAR(20),
            email VARCHAR(255),
            gst_number VARCHAR(50),
            owner_id INT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
            INDEX idx_owner (owner_id)
        ) ENGINE=InnoDB;

        -- Employee tokens table
        CREATE TABLE IF NOT EXISTS employee_tokens (
            id INT AUTO_INCREMENT PRIMARY KEY,
            token VARCHAR(255) UNIQUE NOT NULL,
            shop_id INT NOT NULL,
            created_by INT NOT NULL,
            is_used BOOLEAN DEFAULT FALSE,
            used_by INT NULL,
            expires_at TIMESTAMP NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
            FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (used_by) REFERENCES users(id) ON DELETE SET NULL,
            INDEX idx_token (token),
            INDEX idx_shop (shop_id)
        ) ENGINE=InnoDB;

        -- Shop employees relationship table
        CREATE TABLE IF NOT EXISTS shop_employees (
            id INT AUTO_INCREMENT PRIMARY KEY,
            shop_id INT NOT NULL,
            user_id INT NOT NULL,
            role ENUM('owner', 'manager', 'employee') DEFAULT 'employee',
            permissions JSON,
            joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            UNIQUE KEY unique_shop_user (shop_id, user_id),
            INDEX idx_shop_user (shop_id, user_id)
        ) ENGINE=InnoDB;

        -- Customers table
        CREATE TABLE IF NOT EXISTS customers (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            phone VARCHAR(20) NOT NULL,
            email VARCHAR(255),
            address TEXT,
            shop_id INT NOT NULL,
            created_by INT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
            FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
            INDEX idx_phone (phone),
            INDEX idx_shop (shop_id)
        ) ENGINE=InnoDB;

        -- Bills table
        CREATE TABLE IF NOT EXISTS bills (
            id INT AUTO_INCREMENT PRIMARY KEY,
            bill_number VARCHAR(50) UNIQUE NOT NULL,
            customer_id INT NOT NULL,
            shop_id INT NOT NULL,
            created_by INT NOT NULL,
            total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
            payment_method ENUM('cash', 'card', 'upi', 'cheque', 'bank_transfer') DEFAULT 'cash',
            notes TEXT,
            bill_date DATE NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
            FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
            FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
            INDEX idx_bill_number (bill_number),
            INDEX idx_customer (customer_id),
            INDEX idx_shop (shop_id),
            INDEX idx_date (bill_date)
        ) ENGINE=InnoDB;

        -- Bill items table
        CREATE TABLE IF NOT EXISTS bill_items (
            id INT AUTO_INCREMENT PRIMARY KEY,
            bill_id INT NOT NULL,
            item_name VARCHAR(255) NOT NULL,
            purity ENUM('24K', '22K', '18K', '14K', '10K') NOT NULL,
            gross_weight DECIMAL(8, 3) NOT NULL,
            net_weight DECIMAL(8, 3) NOT NULL,
            rate_per_gram DECIMAL(10, 2) NOT NULL,
            making_charges DECIMAL(10, 2) DEFAULT 0.00,
            other_charges DECIMAL(10, 2) DEFAULT 0.00,
            total_amount DECIMAL(12, 2) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE,
            INDEX idx_bill (bill_id)
        ) ENGINE=InnoDB;

        -- Gold rates table
        CREATE TABLE IF NOT EXISTS gold_rates (
            id INT AUTO_INCREMENT PRIMARY KEY,
            shop_id INT NOT NULL,
            rate_24k DECIMAL(10, 2) NOT NULL,
            rate_22k DECIMAL(10, 2) NOT NULL,
            rate_18k DECIMAL(10, 2) NOT NULL,
            rate_14k DECIMAL(10, 2) NOT NULL,
            rate_date DATE NOT NULL,
            updated_by INT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
            FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE CASCADE,
            UNIQUE KEY unique_shop_date (shop_id, rate_date),
            INDEX idx_shop_date (shop_id, rate_date)
        ) ENGINE=InnoDB;
        ";
        
        try {
            $this->conn->exec($sql);
            
            // Insert default admin user if not exists
            $checkAdmin = $this->conn->prepare("SELECT COUNT(*) FROM users WHERE email = ?");
            $checkAdmin->execute(['admin@goldshop.com']);
            
            if ($checkAdmin->fetchColumn() == 0) {
                $insertAdmin = $this->conn->prepare("
                    INSERT INTO users (email, password_hash, full_name, role, is_verified) 
                    VALUES (?, ?, ?, ?, ?)
                ");
                $insertAdmin->execute([
                    'admin@goldshop.com',
                    password_hash('admin123', PASSWORD_DEFAULT),
                    'System Administrator',
                    'admin',
                    1
                ]);
                error_log("Default admin user created: admin@goldshop.com / admin123");
            }
            
        } catch(PDOException $e) {
            error_log("Table creation error: " . $e->getMessage());
            throw new Exception("Failed to create database tables: " . $e->getMessage());
        }
    }
}

?>