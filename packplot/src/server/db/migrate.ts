import postgres from 'postgres';
import { v4 as uuidv4 } from 'uuid';

const connectionString = process.env.DATABASE_URL ||
  `postgresql://${process.env.POSTGRES_USER || 'user'}:${process.env.POSTGRES_PASSWORD || 'password'}@${process.env.POSTGRES_HOST || 'localhost'}:${process.env.POSTGRES_PORT || '5432'}/${process.env.POSTGRES_DB || 'packplot'}`;

const sql = postgres(connectionString);

const migrations = [
  {
    name: '001_initial_schema',
    up: async () => sql`
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS analyses (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        input_type VARCHAR(10) NOT NULL CHECK (input_type IN ('file', 'url')),
        input_value TEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        completed_at TIMESTAMPTZ
      );

      CREATE TABLE IF NOT EXISTS packages (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        analysis_id UUID NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        version VARCHAR(50) NOT NULL,
        description TEXT,
        license VARCHAR(100),
        is_direct BOOLEAN DEFAULT FALSE,
        UNIQUE(analysis_id, name, version)
      );

      CREATE TABLE IF NOT EXISTS dependencies (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        analysis_id UUID NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
        parent_package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
        child_package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
        version_range VARCHAR(100),
        is_dev BOOLEAN DEFAULT FALSE,
        UNIQUE(parent_package_id, child_package_id)
      );

      CREATE TABLE IF NOT EXISTS vulnerabilities (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        package_id UUID NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
        source VARCHAR(20) NOT NULL,
        cve_id VARCHAR(50),
        severity VARCHAR(10) NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low', 'none')),
        summary TEXT,
        fixed_version VARCHAR(50),
        published_at TIMESTAMPTZ,
        UNIQUE(package_id, cve_id)
      );

      CREATE INDEX IF NOT EXISTS idx_analyses_status ON analyses(status);
      CREATE INDEX IF NOT EXISTS idx_packages_analysis ON packages(analysis_id);
      CREATE INDEX IF NOT EXISTS idx_dependencies_analysis ON dependencies(analysis_id);
      CREATE INDEX IF NOT EXISTS idx_vulnerabilities_package ON vulnerabilities(package_id);
    `,
  },
];

async function runMigrations() {
  console.log('Running database migrations...');

  await sql`CREATE TABLE IF NOT EXISTS migrations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) UNIQUE NOT NULL,
    executed_at TIMESTAMPTZ DEFAULT NOW()
  )`;

  for (const migration of migrations) {
    const [existing] = await sql`SELECT * FROM migrations WHERE name = ${migration.name}`;

    if (!existing) {
      console.log(`Running migration: ${migration.name}`);
      await migration.up();
      await sql`INSERT INTO migrations (name) VALUES (${migration.name})`;
      console.log(`Completed: ${migration.name}`);
    } else {
      console.log(`Skipping (already executed): ${migration.name}`);
    }
  }

  console.log('All migrations completed!');
  await sql.end();
}

runMigrations()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
