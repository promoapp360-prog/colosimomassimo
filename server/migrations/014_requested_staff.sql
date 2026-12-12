-- Migrazione additiva: operatore richiesto (lettera R sul box agenda), default false.

ALTER TABLE appointments ADD COLUMN IF NOT EXISTS requested_staff BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE appointment_services ADD COLUMN IF NOT EXISTS requested_staff BOOLEAN NOT NULL DEFAULT false;
