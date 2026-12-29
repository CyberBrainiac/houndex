// The setup file of the database tests (openspec change 261217-1318, DB9).
// A missing DATABASE_URL stops the run, so CI cannot pass with no database.
if (!process.env.DATABASE_URL) {
  throw new Error(
    'DATABASE_URL is missing: the database tests need the test database houndex_test (docs/development.md "Database")',
  );
}
