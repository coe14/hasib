BEGIN;
-- Reinstall the original row guard and cover bulk truncation too.
DROP TRIGGER IF EXISTS audit_logs_append_only ON "AuditLog";
CREATE TRIGGER audit_logs_append_only BEFORE UPDATE OR DELETE OR TRUNCATE
ON "AuditLog" FOR EACH STATEMENT EXECUTE FUNCTION hasib_prevent_audit_mutation();

ALTER TYPE "DonationStatus" ADD VALUE 'REJECTED' BEFORE 'CANCELLED';
ALTER TABLE "RefreshToken" ADD COLUMN "familyId" TEXT;
UPDATE "RefreshToken" SET "familyId" = "id";
ALTER TABLE "RefreshToken" ALTER COLUMN "familyId" SET NOT NULL;
CREATE INDEX "RefreshToken_familyId_idx" ON "RefreshToken" ("familyId");

ALTER TABLE "RewardLedger"
  ADD COLUMN "reversedAt" TIMESTAMP(3),
  ADD COLUMN "previousStatus" "TaskStatus" NOT NULL DEFAULT 'TODO',
  ADD CONSTRAINT prior_open CHECK ("previousStatus" IN ('TODO','IN_PROGRESS'));
ALTER TABLE "Task" ADD CONSTRAINT completed_time
  CHECK (("status" = 'DONE') = ("completedAt" IS NOT NULL)) NOT VALID;
ALTER TABLE "AdminQueueItem" ADD CONSTRAINT resolved_time
  CHECK (("status" = 'RESOLVED') = ("resolvedAt" IS NOT NULL)) NOT VALID;
CREATE TABLE "MutationKey" (
  "actorId" TEXT NOT NULL, "key" TEXT NOT NULL, "operation" TEXT NOT NULL,
  PRIMARY KEY ("actorId", "key")
);
CREATE TABLE "ReflectionDraft" (
  "userId" TEXT PRIMARY KEY REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "content" TEXT NOT NULL CHECK (char_length("content") <= 20000),
  "revision" INTEGER NOT NULL CHECK ("revision" > 0)
);
COMMIT;
