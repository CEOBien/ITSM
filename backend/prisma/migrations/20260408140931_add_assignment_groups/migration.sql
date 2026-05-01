-- Xoa du lieu cu de tranh vi pham FK khi chuyen sang bang moi
UPDATE "incidents" SET "assigned_group_id" = NULL WHERE "assigned_group_id" IS NOT NULL;
UPDATE "changes" SET "org_unit_id" = NULL WHERE "org_unit_id" IS NOT NULL;

-- DropForeignKey
ALTER TABLE "incidents" DROP CONSTRAINT "incidents_assigned_group_id_fkey";

-- CreateTable
CREATE TABLE "assignment_groups" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "email" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assignment_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assignment_group_members" (
    "group_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'MEMBER',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "assignment_group_members_pkey" PRIMARY KEY ("group_id","user_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "assignment_groups_code_key" ON "assignment_groups"("code");

-- CreateIndex
CREATE INDEX "assignment_group_members_user_id_idx" ON "assignment_group_members"("user_id");

-- AddForeignKey
ALTER TABLE "assignment_group_members" ADD CONSTRAINT "assignment_group_members_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "assignment_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignment_group_members" ADD CONSTRAINT "assignment_group_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_assigned_group_id_fkey" FOREIGN KEY ("assigned_group_id") REFERENCES "assignment_groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;
