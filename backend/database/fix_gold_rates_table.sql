-- Fix gold_rates table to add missing updated_at column
USE gold_shop_db;

-- Check if updated_at column exists, if not add it
ALTER TABLE gold_rates 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
AFTER created_at;

-- Verify the table structure
DESCRIBE gold_rates;
