-- Migration: them org_unit_id vao user_roles
-- Cho phep gan role cho user trong pham vi mot don vi to chuc cu the

ALTER TABLE "user_roles" ADD COLUMN "org_unit_id" TEXT;

ALTER TABLE "user_roles"
  ADD CONSTRAINT "user_roles_org_unit_id_fkey"
  FOREIGN KEY ("org_unit_id")
  REFERENCES "org_units"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "user_roles_org_unit_id_idx" ON "user_roles"("org_unit_id");
