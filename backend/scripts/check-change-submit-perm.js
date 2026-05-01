  require('dotenv/config');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  try {
    const sql = `
      SELECT r.code AS role_code, p.resource, p.action, p.scope
      FROM role_permissions rp
      JOIN roles r ON r.id = rp.role_id
      JOIN permissions p ON p.id = rp.permission_id
      WHERE r.code IN ('change_manager', 'l2_agent', 'admin')
        AND p.resource = 'change'
        AND p.action = 'submit'
      ORDER BY r.code, p.scope
    `;
    const rows = await prisma.$queryRawUnsafe(sql);
    console.log(JSON.stringify(rows, null, 2));
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
