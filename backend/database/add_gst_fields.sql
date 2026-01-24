-- Add GST fields to bills table
ALTER TABLE bills
ADD COLUMN subtotal DECIMAL(10, 2) DEFAULT 0 AFTER total_amount,
ADD COLUMN gst_rate DECIMAL(5, 2) DEFAULT 0 AFTER subtotal,
ADD COLUMN gst_amount DECIMAL(10, 2) DEFAULT 0 AFTER gst_rate,
ADD COLUMN making_charges DECIMAL(10, 2) DEFAULT 0 AFTER gst_amount;

-- Update final_amount to be computed from total_amount (which includes GST)
-- No changes needed to final_amount column structure
