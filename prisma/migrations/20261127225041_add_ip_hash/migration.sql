-- AlterTable
ALTER TABLE "feedback" ADD COLUMN     "ip_hash" VARCHAR(64);

-- CreateIndex
CREATE INDEX "feedback_branch_id_ip_hash_created_at_idx" ON "feedback"("branch_id", "ip_hash", "created_at");
