-- File: backend/database/schema.sql
-- Gold Shop Management System Database Schema

CREATE DATABASE IF NOT EXISTS gold_shop_db;
USE gold_shop_db;

-- Users table (for authentication)
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone_number VARCHAR(15) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role ENUM('admin', 'shop_owner', 'employee') DEFAULT 'employee',
    is_admin BOOLEAN DEFAULT FALSE,
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Shops table
CREATE TABLE shops (
    id INT AUTO_INCREMENT PRIMARY KEY,
    owner_id INT NOT NULL,
    shop_name VARCHAR(255) NOT NULL,
    shop_address TEXT,
    shop_phone VARCHAR(15),
    shop_email VARCHAR(255),
    gst_number VARCHAR(50),
    business_type VARCHAR(100) DEFAULT 'Gold Shop',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Employee tokens table (for shop employees)
CREATE TABLE employee_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shop_id INT NOT NULL,
    token VARCHAR(255) UNIQUE NOT NULL,
    employee_name VARCHAR(255),
    employee_phone VARCHAR(15),
    is_active BOOLEAN DEFAULT TRUE,
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    used_at TIMESTAMP NULL,
    FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

-- Shop users junction table (for employees joining shops)
CREATE TABLE shop_users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shop_id INT NOT NULL,
    user_id INT NOT NULL,
    role ENUM('owner', 'employee') DEFAULT 'employee',
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_shop_user (shop_id, user_id)
);

-- Customers table
CREATE TABLE customers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shop_id INT NOT NULL,
    phone_number VARCHAR(15) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    address TEXT,
    created_by INT NOT NULL,
    first_visit TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_visit TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id),
    UNIQUE KEY unique_customer_shop (shop_id, phone_number)
);

-- Bills table
CREATE TABLE bills (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shop_id INT NOT NULL,
    bill_number VARCHAR(50) NOT NULL,
    customer_phone VARCHAR(15) NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    customer_email VARCHAR(255),
    customer_address TEXT,
    total_amount DECIMAL(10, 2) NOT NULL,
    discount DECIMAL(10, 2) DEFAULT 0,
    final_amount DECIMAL(10, 2) NOT NULL,
    payment_method ENUM('cash', 'card', 'upi', 'bank_transfer') DEFAULT 'cash',
    notes TEXT,
    created_by INT NOT NULL,
    bill_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id),
    UNIQUE KEY unique_bill_number_shop (shop_id, bill_number)
);

-- Bill items table (gold items in each bill)
CREATE TABLE bill_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bill_id INT NOT NULL,
    item_type VARCHAR(100) NOT NULL, -- ring, necklace, bracelet, etc.
    gold_type ENUM('24K', '22K', '18K', '14K') NOT NULL,
    weight_grams DECIMAL(8, 3) NOT NULL,
    rate_per_gram DECIMAL(10, 2) NOT NULL,
    making_charges DECIMAL(10, 2) DEFAULT 0,
    item_amount DECIMAL(10, 2) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE
);

-- Gold rates table (daily rates by shop)
CREATE TABLE gold_rates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shop_id INT NOT NULL,
    rate_24k DECIMAL(10, 2) NOT NULL,
    rate_22k DECIMAL(10, 2) NOT NULL,
    rate_18k DECIMAL(10, 2) NOT NULL,
    rate_14k DECIMAL(10, 2) NOT NULL,
    updated_by INT NOT NULL,
    rate_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (shop_id) REFERENCES shops(id) ON DELETE CASCADE,
    FOREIGN KEY (updated_by) REFERENCES users(id),
    UNIQUE KEY unique_shop_date (shop_id, rate_date)
);

-- Customer stats table (for analytics)
CREATE TABLE customer_stats (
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
);

-- Indexes for better performance
CREATE INDEX idx_bills_shop_date ON bills(shop_id, bill_date);
CREATE INDEX idx_bills_customer_phone ON bills(customer_phone);
CREATE INDEX idx_customers_phone ON customers(phone_number);
CREATE INDEX idx_customers_shop ON customers(shop_id);
CREATE INDEX idx_bill_items_bill ON bill_items(bill_id);
CREATE INDEX idx_gold_rates_shop_date ON gold_rates(shop_id, rate_date);

-- Insert default admin user (password: admin123)
INSERT INTO users (email, phone_number, password_hash, full_name, is_admin, is_verified) 
VALUES ('admin@goldshop.com', '9999999999', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'System Admin', TRUE, TRUE);