-- The expression index of the fresh postings (openspec change 261217-1358, FM2). Prisma cannot
-- declare an expression index: schema.prisma names it in a comment, and `prisma migrate diff`
-- does not drop it.
-- CreateIndex
CREATE INDEX IF NOT EXISTS "vacancy_posting_fresh_idx" ON "vacancy_posting" ((coalesce("site_updated_at", "published_at")));
