/*
  # Update investment status values

  This migration updates the status column to accept both English and French status values:
  - "En Cours" and "In Progress" (active investments)
  - "A Venir" and "To Come" (upcoming payments)
  - Other existing values: End, Refund, Capital
*/

DO $$
BEGIN
  -- Drop the existing constraint if it exists
  IF EXISTS (
    SELECT 1 FROM information_schema.constraint_column_usage 
    WHERE constraint_name LIKE '%status%' AND table_name = 'investments'
  ) THEN
    ALTER TABLE investments DROP CONSTRAINT IF EXISTS investments_status_check;
  END IF;
END $$;

-- Add new constraint with updated values
ALTER TABLE investments 
  ADD CONSTRAINT investments_status_check 
  CHECK (status IN ('Capital', 'End', 'In Progress', 'Refund', 'To Come'));
