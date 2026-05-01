const { Pool } = require('pg');

const pool = new Pool({ connectionString: 'postgresql://postgres:123456@localhost:5432/itsm_db' });

async function run() {
  const client = await pool.connect();
  try {
    const steps = [
      `UPDATE incidents SET assigned_group_id = NULL WHERE assigned_group_id IS NOT NULL`,
      `UPDATE changes SET org_unit_id = NULL WHERE org_unit_id IS NOT NULL`,
      `ALTER TABLE incidents DROP CONSTRAINT IF EXISTS incidents_assigned_group_id_fkey`,
      `CREATE TABLE IF NOT EXISTS assignment_groups (
        id TEXT NOT NULL,
        name TEXT NOT NULL,
        code TEXT NOT NULL,
        description TEXT,
        email TEXT,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT assignment_groups_pkey PRIMARY KEY (id)
      )`,
      `CREATE UNIQUE INDEX IF NOT EXISTS assignment_groups_code_key ON assignment_groups(code)`,
      `CREATE TABLE IF NOT EXISTS assignment_group_members (
        group_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'MEMBER',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT assignment_group_members_pkey PRIMARY KEY (group_id, user_id)
      )`,
      `CREATE INDEX IF NOT EXISTS assignment_group_members_user_id_idx ON assignment_group_members(user_id)`,
      `ALTER TABLE assignment_group_members DROP CONSTRAINT IF EXISTS assignment_group_members_group_id_fkey`,
      `ALTER TABLE assignment_group_members ADD CONSTRAINT assignment_group_members_group_id_fkey FOREIGN KEY (group_id) REFERENCES assignment_groups(id) ON DELETE CASCADE ON UPDATE CASCADE`,
      `ALTER TABLE assignment_group_members DROP CONSTRAINT IF EXISTS assignment_group_members_user_id_fkey`,
      `ALTER TABLE assignment_group_members ADD CONSTRAINT assignment_group_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE`,
      `ALTER TABLE incidents ADD CONSTRAINT incidents_assigned_group_id_fkey FOREIGN KEY (assigned_group_id) REFERENCES assignment_groups(id) ON DELETE SET NULL ON UPDATE CASCADE`,
    ];

    for (const sql of steps) {
      await client.query(sql);
      process.stdout.write('.');
    }
    console.log('\nMigration applied successfully!');
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch(e => { console.error('\nError:', e.message); process.exit(1); });
