-- Apply once in Supabase SQL Editor to enable Cash on Delivery.
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) NOT NULL DEFAULT 'unpaid',
  ADD COLUMN IF NOT EXISTS payment_method VARCHAR(30) NOT NULL DEFAULT 'cash_on_delivery';

-- Older Razorpay experiments may have left these unpaid gateway states behind.
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_status_check;
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_status_cod_check;
UPDATE orders SET payment_status = 'unpaid' WHERE payment_status IN ('created', 'failed');

ALTER TABLE orders
  ADD CONSTRAINT orders_payment_status_cod_check
  CHECK (payment_status IN ('unpaid', 'paid', 'refunded'));

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_method_check;
ALTER TABLE orders
  ADD CONSTRAINT orders_payment_method_check
  CHECK (payment_method IN ('cash_on_delivery'));
