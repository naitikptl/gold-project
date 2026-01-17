-- Add role column to existing users table
USE gold_shop_db;

ALTER TABLE users 
ADD COLUMN role ENUM('admin', 'shop_owner', 'employee') DEFAULT 'employee' 
AFTER full_name;
