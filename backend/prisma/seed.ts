/**
 * Seed dữ liệu khởi tạo cho hệ thống ITSM
 * Thứ tự: Permissions -> Roles -> RolePermissions -> LookupValues -> PriorityConfigs
 *         -> SlaRules -> WorkflowConfigs -> ApprovalConfigs -> NotificationRules
 *         -> SystemConfigs -> OrgUnits -> Users
 *
 * Chạy: npx prisma db seed
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcryptjs';

// Prisma v7: dùng driver adapter thay vì url trong schema.prisma
const pool = new Pool({ connectionString: process.env['DATABASE_URL'] });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Bắt đầu seed dữ liệu...');

  await seedPermissions();
  await seedRoles();
  await seedRolePermissions();
  await seedLookupValues();
  await seedPriorityConfigs();
  await seedSlaRules();
  await seedWorkflowConfigs();
  await seedApprovalConfigs();
  await seedNotificationTemplates();
  await seedNotificationRules();
  await seedSystemConfigs();
  await seedOrgUnits();
  await seedUsers();
  await seedAssignmentGroups();
  await seedKnowledge();

  console.log('✅ Seed hoàn thành!');
}

// ============================================================
// 1. PERMISSIONS
// ============================================================
async function seedPermissions() {
  console.log('  -> Seeding permissions...');

  const permissions = [
    // ── Incident ───────────────────────────────────────────────────────────────
    { resource: 'incident', action: 'create',   scope: 'all',   description: 'Tạo sự cố mới' },
    { resource: 'incident', action: 'read',     scope: 'own',   description: 'Xem sự cố của mình' },
    { resource: 'incident', action: 'read',     scope: 'group', description: 'Xem sự cố trong nhóm' },
    { resource: 'incident', action: 'read',     scope: 'all',   description: 'Xem tất cả sự cố' },
    { resource: 'incident', action: 'update',   scope: 'own',   description: 'Cập nhật sự cố của mình' },
    { resource: 'incident', action: 'update',   scope: 'all',   description: 'Cập nhật bất kỳ sự cố' },
    { resource: 'incident', action: 'assign',   scope: 'group', description: 'Phân công trong nhóm' },
    { resource: 'incident', action: 'assign',   scope: 'all',   description: 'Phân công bất kỳ sự cố' },
    { resource: 'incident', action: 'escalate', scope: 'all',   description: 'Leo thang sự cố' },
    { resource: 'incident', action: 'resolve',  scope: 'group', description: 'Giải quyết sự cố trong nhóm' },
    { resource: 'incident', action: 'resolve',  scope: 'all',   description: 'Giải quyết bất kỳ sự cố' },
    { resource: 'incident', action: 'close',    scope: 'own',   description: 'Tự đóng ticket của mình (end user)' },
    { resource: 'incident', action: 'close',    scope: 'all',   description: 'Đóng bất kỳ sự cố' },
    { resource: 'incident', action: 'comment',  scope: 'all',   description: 'Bình luận sự cố' },
    // ── Change ─────────────────────────────────────────────────────────────────
    { resource: 'change', action: 'create',    scope: 'all',   description: 'Tạo yêu cầu thay đổi (CR)' },
    { resource: 'change', action: 'read',      scope: 'own',   description: 'Xem CR của mình' },
    { resource: 'change', action: 'read',      scope: 'all',   description: 'Xem tất cả yêu cầu thay đổi' },
    { resource: 'change', action: 'update',    scope: 'own',   description: 'Cập nhật CR của mình' },
    { resource: 'change', action: 'update',    scope: 'all',   description: 'Cập nhật bất kỳ CR' },
    { resource: 'change', action: 'submit',    scope: 'own',   description: 'Gửi CR của mình để xét duyệt' },
    { resource: 'change', action: 'submit',    scope: 'all',   description: 'Gửi bất kỳ CR để xét duyệt' },
    { resource: 'change', action: 'approve',   scope: 'all',   description: 'Phê duyệt yêu cầu thay đổi (CAB)' },
    { resource: 'change', action: 'reject',    scope: 'all',   description: 'Từ chối yêu cầu thay đổi (CAB)' },
    { resource: 'change', action: 'schedule',  scope: 'all',   description: 'Lên lịch triển khai' },
    { resource: 'change', action: 'implement', scope: 'all',   description: 'Triển khai thay đổi' },
    { resource: 'change', action: 'complete',  scope: 'all',   description: 'Hoàn thành thay đổi' },
    { resource: 'change', action: 'rollback',  scope: 'all',   description: 'Thực hiện rollback' },
    { resource: 'change', action: 'comment',   scope: 'all',   description: 'Bình luận CR' },
    // ── User ───────────────────────────────────────────────────────────────────
    { resource: 'user', action: 'manage', scope: 'all', description: 'Quản lý người dùng (tạo, sửa, xóa)' },
    { resource: 'user', action: 'read',   scope: 'all', description: 'Xem danh sách người dùng' },
    // ── Config ─────────────────────────────────────────────────────────────────
    { resource: 'config', action: 'sla',          scope: 'all', description: 'Cấu hình chính sách SLA' },
    { resource: 'config', action: 'workflow',     scope: 'all', description: 'Cấu hình quy trình làm việc' },
    { resource: 'config', action: 'rbac',         scope: 'all', description: 'Quản lý role và phân quyền' },
    { resource: 'config', action: 'notification', scope: 'all', description: 'Cấu hình thông báo & email' },
    // ── Dashboard ──────────────────────────────────────────────────────────────
    { resource: 'dashboard', action: 'read',   scope: 'all', description: 'Xem dashboard tổng quan' },
    { resource: 'dashboard', action: 'report', scope: 'all', description: 'Xem báo cáo thống kê' },
    // ── Audit Log ──────────────────────────────────────────────────────────────
    { resource: 'audit', action: 'read',   scope: 'all', description: 'Xem lịch sử thay đổi' },
    { resource: 'audit', action: 'export', scope: 'all', description: 'Xuất audit log ra CSV/Excel' },
    // ── Org Unit ───────────────────────────────────────────────────────────────
    { resource: 'org', action: 'read',   scope: 'all', description: 'Xem đơn vị tổ chức' },
    { resource: 'org', action: 'manage', scope: 'all', description: 'Quản lý đơn vị tổ chức' },
    // ── Knowledge Management ───────────────────────────────────────────────────
    { resource: 'knowledge', action: 'read',   scope: 'all', description: 'Xem bài viết tri thức đã xuất bản' },
    { resource: 'knowledge', action: 'write',  scope: 'all', description: 'Tạo và sửa bài viết tri thức' },
    { resource: 'knowledge', action: 'review', scope: 'all', description: 'Duyệt và xuất bản bài viết' },
    { resource: 'knowledge', action: 'manage', scope: 'all', description: 'Quản lý danh mục và toàn bộ tri thức' },
  ];

  for (const perm of permissions) {
    await prisma.permission.upsert({
      where: { resource_action_scope: { resource: perm.resource, action: perm.action, scope: perm.scope } },
      update: { description: perm.description },
      create: perm,
    });
  }
}

// ============================================================
// 2. ROLES
// ============================================================
async function seedRoles() {
  console.log('  -> Seeding roles...');

  const roles = [
    { code: 'admin',               name: 'Administrator',        description: 'Toàn quyền hệ thống',                                                isSystem: true  },
    { code: 'incident_manager',    name: 'Incident Manager',     description: 'Quản lý leo thang, báo cáo, theo dõi SLA',                           isSystem: true  },
    { code: 'change_manager',      name: 'Change Manager',       description: 'Quản lý CR, lịch trình triển khai, điều phối CAB',                   isSystem: true  },
    { code: 'cab_member',          name: 'CAB Member',           description: 'Thành viên Hội đồng tư vấn thay đổi — phê duyệt CR',                 isSystem: true  },
    { code: 'l2_agent',            name: 'L2 Agent',             description: 'Chuyên gia xử lý sự cố cấp L2, viết tri thức',                       isSystem: true  },
    { code: 'l1_agent',            name: 'L1 Agent',             description: 'Tiếp nhận, phân loại, chuyển nhóm, leo thang lên L2',                isSystem: true  },
    { code: 'knowledge_reviewer',  name: 'Knowledge Reviewer',   description: 'Biên tập viên tri thức — duyệt và xuất bản bài viết KM',             isSystem: true  },
    { code: 'end_user',            name: 'End User',             description: 'Người dùng cuối — mở ticket, theo dõi ticket của mình',              isSystem: true  },
    { code: 'viewer',              name: 'Viewer',               description: 'Chỉ xem báo cáo, dashboard và bài viết tri thức đã xuất bản',        isSystem: false },
  ];

  for (const role of roles) {
    await prisma.role.upsert({
      where: { code: role.code },
      update: { name: role.name, description: role.description },
      create: role,
    });
  }
}

// ============================================================
// 3. ROLE PERMISSIONS
// ============================================================
async function seedRolePermissions() {
  console.log('  -> Seeding role permissions...');

  // Xóa toàn bộ role_permission rồi insert lại từ đầu
  // để đảm bảo không còn quyền sai/thừa từ các lần seed trước
  await prisma.rolePermission.deleteMany();
  console.log('    Đã xóa toàn bộ role_permission cũ');

  const allPerms = await prisma.permission.findMany();
  const roles    = await prisma.role.findMany();

  const p = (resource: string, action: string, scope: string) =>
    allPerms.find((x) => x.resource === resource && x.action === action && x.scope === scope);
  const r = (code: string) => roles.find((x) => x.code === code);

  // Danh sách [roleCode, resource, action, scope] cần gán
  // ─────────────────────────────────────────────────────────────────────────────
  //  MATRIX ĐẦY ĐỦ — thay đổi tại đây khi nghiệp vụ thay đổi, KHÔNG sửa code
  // ─────────────────────────────────────────────────────────────────────────────
  const matrix: { roleCode: string; resource: string; action: string; scope: string }[] = [

    // ══════════════════════════════════════════════════════════════════
    // ADMIN — toàn quyền
    // ══════════════════════════════════════════════════════════════════
    ...allPerms.map((x) => ({ roleCode: 'admin', resource: x.resource, action: x.action, scope: x.scope })),

    // ══════════════════════════════════════════════════════════════════
    // INCIDENT MANAGER
    // Quản lý toàn bộ vòng đời sự cố, theo dõi SLA, xem báo cáo
    // ══════════════════════════════════════════════════════════════════
    { roleCode: 'incident_manager', resource: 'incident',  action: 'create',   scope: 'all' },
    { roleCode: 'incident_manager', resource: 'incident',  action: 'read',     scope: 'all' },
    { roleCode: 'incident_manager', resource: 'incident',  action: 'update',   scope: 'all' },
    { roleCode: 'incident_manager', resource: 'incident',  action: 'assign',   scope: 'all' },
    { roleCode: 'incident_manager', resource: 'incident',  action: 'escalate', scope: 'all' },
    { roleCode: 'incident_manager', resource: 'incident',  action: 'resolve',  scope: 'all' },
    { roleCode: 'incident_manager', resource: 'incident',  action: 'close',    scope: 'all' },
    { roleCode: 'incident_manager', resource: 'incident',  action: 'comment',  scope: 'all' },
    { roleCode: 'incident_manager', resource: 'change',    action: 'read',     scope: 'all' },
    { roleCode: 'incident_manager', resource: 'change',    action: 'comment',  scope: 'all' },
    { roleCode: 'incident_manager', resource: 'dashboard', action: 'read',     scope: 'all' },
    { roleCode: 'incident_manager', resource: 'dashboard', action: 'report',   scope: 'all' },
    { roleCode: 'incident_manager', resource: 'audit',     action: 'read',     scope: 'all' },
    { roleCode: 'incident_manager', resource: 'audit',     action: 'export',   scope: 'all' },
    { roleCode: 'incident_manager', resource: 'user',      action: 'read',     scope: 'all' },
    { roleCode: 'incident_manager', resource: 'org',       action: 'read',     scope: 'all' },
    { roleCode: 'incident_manager', resource: 'config',    action: 'sla',      scope: 'all' },   // Có thể điều chỉnh SLA
    { roleCode: 'incident_manager', resource: 'knowledge', action: 'read',     scope: 'all' },
    { roleCode: 'incident_manager', resource: 'knowledge', action: 'write',    scope: 'all' },
    { roleCode: 'incident_manager', resource: 'knowledge', action: 'review',   scope: 'all' },   // Duyệt bài viết KM liên quan đến incident

    // ══════════════════════════════════════════════════════════════════
    // CHANGE MANAGER
    // Điều phối toàn bộ CR, lịch trình, rollback, điều phối CAB
    // ══════════════════════════════════════════════════════════════════
    { roleCode: 'change_manager', resource: 'change',    action: 'create',    scope: 'all' },
    { roleCode: 'change_manager', resource: 'change',    action: 'read',      scope: 'all' },
    { roleCode: 'change_manager', resource: 'change',    action: 'update',    scope: 'all' },
    { roleCode: 'change_manager', resource: 'change',    action: 'submit',    scope: 'all' },
    { roleCode: 'change_manager', resource: 'change',    action: 'approve',   scope: 'all' },   // Phê duyệt EMERGENCY
    { roleCode: 'change_manager', resource: 'change',    action: 'reject',    scope: 'all' },
    { roleCode: 'change_manager', resource: 'change',    action: 'schedule',  scope: 'all' },
    { roleCode: 'change_manager', resource: 'change',    action: 'implement', scope: 'all' },
    { roleCode: 'change_manager', resource: 'change',    action: 'complete',  scope: 'all' },
    { roleCode: 'change_manager', resource: 'change',    action: 'rollback',  scope: 'all' },
    { roleCode: 'change_manager', resource: 'change',    action: 'comment',   scope: 'all' },
    { roleCode: 'change_manager', resource: 'incident',  action: 'read',      scope: 'all' },   // Xem incident để đánh giá impact CR
    { roleCode: 'change_manager', resource: 'incident',  action: 'comment',   scope: 'all' },
    { roleCode: 'change_manager', resource: 'dashboard', action: 'read',      scope: 'all' },
    { roleCode: 'change_manager', resource: 'dashboard', action: 'report',    scope: 'all' },
    { roleCode: 'change_manager', resource: 'audit',     action: 'read',      scope: 'all' },
    { roleCode: 'change_manager', resource: 'audit',     action: 'export',    scope: 'all' },
    { roleCode: 'change_manager', resource: 'user',      action: 'read',      scope: 'all' },
    { roleCode: 'change_manager', resource: 'org',       action: 'read',      scope: 'all' },
    { roleCode: 'change_manager', resource: 'config',    action: 'workflow',  scope: 'all' },   // Điều chỉnh workflow
    { roleCode: 'change_manager', resource: 'knowledge', action: 'read',      scope: 'all' },
    { roleCode: 'change_manager', resource: 'knowledge', action: 'write',     scope: 'all' },
    { roleCode: 'change_manager', resource: 'knowledge', action: 'review',    scope: 'all' },

    // ══════════════════════════════════════════════════════════════════
    // CAB MEMBER
    // Bỏ phiếu phê duyệt CR, xem incident để đánh giá rủi ro
    // ══════════════════════════════════════════════════════════════════
    { roleCode: 'cab_member', resource: 'change',    action: 'read',    scope: 'all' },
    { roleCode: 'cab_member', resource: 'change',    action: 'approve', scope: 'all' },
    { roleCode: 'cab_member', resource: 'change',    action: 'reject',  scope: 'all' },
    { roleCode: 'cab_member', resource: 'change',    action: 'comment', scope: 'all' },
    { roleCode: 'cab_member', resource: 'incident',  action: 'read',    scope: 'all' },   // Xem incident liên quan khi review CR
    { roleCode: 'cab_member', resource: 'dashboard', action: 'read',    scope: 'all' },
    { roleCode: 'cab_member', resource: 'knowledge', action: 'read',    scope: 'all' },

    // ══════════════════════════════════════════════════════════════════
    // L2 AGENT
    // Chuyên gia xử lý, tiếp nhận escalation, tạo CR, viết tri thức
    // ══════════════════════════════════════════════════════════════════
    { roleCode: 'l2_agent', resource: 'incident',  action: 'create',   scope: 'all'   },
    { roleCode: 'l2_agent', resource: 'incident',  action: 'read',     scope: 'all'   },   // Xem tất cả để xử lý escalation
    { roleCode: 'l2_agent', resource: 'incident',  action: 'update',   scope: 'all'   },
    { roleCode: 'l2_agent', resource: 'incident',  action: 'assign',   scope: 'all'   },   // Nhận ticket hoặc chuyển nhóm
    { roleCode: 'l2_agent', resource: 'incident',  action: 'escalate', scope: 'all'   },
    { roleCode: 'l2_agent', resource: 'incident',  action: 'resolve',  scope: 'all'   },   // Giải quyết (workflow yêu cầu :all)
    { roleCode: 'l2_agent', resource: 'incident',  action: 'close',    scope: 'all'   },
    { roleCode: 'l2_agent', resource: 'incident',  action: 'comment',  scope: 'all'   },
    { roleCode: 'l2_agent', resource: 'change',    action: 'create',   scope: 'all'   },
    { roleCode: 'l2_agent', resource: 'change',    action: 'read',     scope: 'all'   },
    { roleCode: 'l2_agent', resource: 'change',    action: 'update',   scope: 'own'   },
    { roleCode: 'l2_agent', resource: 'change',    action: 'submit',   scope: 'own'   },
    { roleCode: 'l2_agent', resource: 'change',    action: 'implement',scope: 'all'   },
    { roleCode: 'l2_agent', resource: 'change',    action: 'comment',  scope: 'all'   },
    { roleCode: 'l2_agent', resource: 'dashboard', action: 'read',     scope: 'all'   },
    { roleCode: 'l2_agent', resource: 'user',      action: 'read',     scope: 'all'   },
    { roleCode: 'l2_agent', resource: 'org',       action: 'read',     scope: 'all'   },
    { roleCode: 'l2_agent', resource: 'knowledge', action: 'read',     scope: 'all'   },
    { roleCode: 'l2_agent', resource: 'knowledge', action: 'write',    scope: 'all'   },   // Soạn và gửi bài đi duyệt

    // ══════════════════════════════════════════════════════════════════
    // L1 AGENT
    // Service Desk tiếp nhận, phân loại, xử lý cơ bản, leo thang L2
    // ══════════════════════════════════════════════════════════════════
    { roleCode: 'l1_agent', resource: 'incident',  action: 'create',   scope: 'all'   },
    { roleCode: 'l1_agent', resource: 'incident',  action: 'read',     scope: 'all'   },
    { roleCode: 'l1_agent', resource: 'incident',  action: 'update',   scope: 'all'   },
    { roleCode: 'l1_agent', resource: 'incident',  action: 'assign',   scope: 'all'   },
    { roleCode: 'l1_agent', resource: 'incident',  action: 'escalate', scope: 'all'   },
    { roleCode: 'l1_agent', resource: 'incident',  action: 'resolve',  scope: 'group' },   // Chỉ resolve trong nhóm mình
    { roleCode: 'l1_agent', resource: 'incident',  action: 'close',    scope: 'all'   },
    { roleCode: 'l1_agent', resource: 'incident',  action: 'comment',  scope: 'all'   },
    { roleCode: 'l1_agent', resource: 'change',    action: 'read',     scope: 'all'   },   // Xem CR để biết lịch maintenance
    { roleCode: 'l1_agent', resource: 'dashboard', action: 'read',     scope: 'all'   },
    { roleCode: 'l1_agent', resource: 'user',      action: 'read',     scope: 'all'   },
    { roleCode: 'l1_agent', resource: 'org',       action: 'read',     scope: 'all'   },
    { roleCode: 'l1_agent', resource: 'knowledge', action: 'read',     scope: 'all'   },   // Tra cứu để xử lý incident

    // ══════════════════════════════════════════════════════════════════
    // KNOWLEDGE REVIEWER
    // Biên tập viên tri thức: duyệt, xuất bản, quản lý danh mục
    // ══════════════════════════════════════════════════════════════════
    { roleCode: 'knowledge_reviewer', resource: 'knowledge', action: 'read',   scope: 'all' },
    { roleCode: 'knowledge_reviewer', resource: 'knowledge', action: 'write',  scope: 'all' },
    { roleCode: 'knowledge_reviewer', resource: 'knowledge', action: 'review', scope: 'all' },
    { roleCode: 'knowledge_reviewer', resource: 'knowledge', action: 'manage', scope: 'all' },
    { roleCode: 'knowledge_reviewer', resource: 'dashboard', action: 'read',   scope: 'all' },

    // ══════════════════════════════════════════════════════════════════
    // END USER
    // Người dùng cuối: mở ticket sự cố, theo dõi CR của mình, đọc KB
    // ══════════════════════════════════════════════════════════════════
    { roleCode: 'end_user', resource: 'incident',  action: 'create',  scope: 'all'  },
    { roleCode: 'end_user', resource: 'incident',  action: 'read',    scope: 'own'  },
    { roleCode: 'end_user', resource: 'incident',  action: 'update',  scope: 'own'  },
    { roleCode: 'end_user', resource: 'incident',  action: 'close',   scope: 'own'  },
    { roleCode: 'end_user', resource: 'incident',  action: 'comment', scope: 'all'  },
    { roleCode: 'end_user', resource: 'change',    action: 'create',  scope: 'all'  },   // Có thể yêu cầu thay đổi
    { roleCode: 'end_user', resource: 'change',    action: 'read',    scope: 'own'  },   // Xem CR của mình
    { roleCode: 'end_user', resource: 'change',    action: 'submit',  scope: 'own'  },   // Gửi CR của mình
    { roleCode: 'end_user', resource: 'change',    action: 'comment', scope: 'all'  },
    { roleCode: 'end_user', resource: 'knowledge', action: 'read',    scope: 'all'  },

    // ══════════════════════════════════════════════════════════════════
    // VIEWER
    // Chỉ xem báo cáo, không thao tác nghiệp vụ
    // ══════════════════════════════════════════════════════════════════
    { roleCode: 'viewer', resource: 'incident',  action: 'read',   scope: 'all' },
    { roleCode: 'viewer', resource: 'change',    action: 'read',   scope: 'all' },
    { roleCode: 'viewer', resource: 'dashboard', action: 'read',   scope: 'all' },
    { roleCode: 'viewer', resource: 'dashboard', action: 'report', scope: 'all' },
    { roleCode: 'viewer', resource: 'audit',     action: 'read',   scope: 'all' },
    { roleCode: 'viewer', resource: 'knowledge', action: 'read',   scope: 'all' },
  ];

  // Gán quyền theo matrix
  const pairs: { roleId: string; permissionId: string }[] = [];
  for (const item of matrix) {
    const role = r(item.roleCode);
    const perm = p(item.resource, item.action, item.scope);
    if (!role || !perm) {
      console.warn(`    [WARN] Không tìm thấy: role=${item.roleCode} perm=${item.resource}:${item.action}:${item.scope}`);
      continue;
    }
    // Loại trùng lặp (admin mapping tạo nhiều bản copies nếu có nhiều scope)
    if (!pairs.find((x) => x.roleId === role.id && x.permissionId === perm.id)) {
      pairs.push({ roleId: role.id, permissionId: perm.id });
    }
  }

  await prisma.rolePermission.createMany({ data: pairs });
  console.log(`    Đã gán ${pairs.length} quyền cho ${roles.length} roles`);
}

// ============================================================
// 4. LOOKUP VALUES
// ============================================================
async function seedLookupValues() {
  console.log('  -> Seeding lookup values...');

  const lookups = [
    // Impact levels
    { groupCode: 'IMPACT_LEVEL', code: 'HIGH', label: 'Cao — Ảnh hưởng toàn hệ thống', orderIndex: 1, color: '#DC2626' },
    { groupCode: 'IMPACT_LEVEL', code: 'MEDIUM', label: 'Trung bình — Ảnh hưởng nhiều người', orderIndex: 2, color: '#D97706' },
    { groupCode: 'IMPACT_LEVEL', code: 'LOW', label: 'Thấp — Ảnh hưởng ít người dùng', orderIndex: 3, color: '#16A34A' },

    // Urgency levels
    { groupCode: 'URGENCY_LEVEL', code: 'HIGH', label: 'Khẩn cấp — Cần xử lý ngay', orderIndex: 1, color: '#DC2626' },
    { groupCode: 'URGENCY_LEVEL', code: 'MEDIUM', label: 'Bình thường — Có thể chờ được', orderIndex: 2, color: '#D97706' },
    { groupCode: 'URGENCY_LEVEL', code: 'LOW', label: 'Thấp — Không cần gấp', orderIndex: 3, color: '#16A34A' },

    // Priority
    { groupCode: 'PRIORITY', code: 'P1', label: 'P1 — Nghiêm trọng (Critical)', orderIndex: 1, color: '#DC2626' },
    { groupCode: 'PRIORITY', code: 'P2', label: 'P2 — Cao (High)', orderIndex: 2, color: '#EA580C' },
    { groupCode: 'PRIORITY', code: 'P3', label: 'P3 — Trung bình (Medium)', orderIndex: 3, color: '#D97706' },
    { groupCode: 'PRIORITY', code: 'P4', label: 'P4 — Thấp (Low)', orderIndex: 4, color: '#16A34A' },

    // Incident status
    { groupCode: 'INCIDENT_STATUS', code: 'NEW', label: 'Mới', orderIndex: 1, color: '#6366F1' },
    { groupCode: 'INCIDENT_STATUS', code: 'IN_PROGRESS', label: 'Đang xử lý', orderIndex: 2, color: '#2563EB' },
    { groupCode: 'INCIDENT_STATUS', code: 'ESCALATED', label: 'Đã leo thăng', orderIndex: 3, color: '#DC2626' },
    { groupCode: 'INCIDENT_STATUS', code: 'RESOLVED', label: 'Đã giải quyết', orderIndex: 4, color: '#16A34A' },
    { groupCode: 'INCIDENT_STATUS', code: 'CLOSED', label: 'Đã đóng', orderIndex: 5, color: '#6B7280' },

    // Change type
    { groupCode: 'CHANGE_TYPE', code: 'STANDARD', label: 'Standard — Tự động phê duyệt', orderIndex: 1, color: '#16A34A' },
    { groupCode: 'CHANGE_TYPE', code: 'NORMAL', label: 'Normal — Cần phê duyệt CAB', orderIndex: 2, color: '#2563EB' },
    { groupCode: 'CHANGE_TYPE', code: 'EMERGENCY', label: 'Emergency — Cần 1 phiếu phê duyệt CAB', orderIndex: 3, color: '#DC2626' },

    // Change status
    { groupCode: 'CHANGE_STATUS', code: 'DRAFT', label: 'Nháp', orderIndex: 1, color: '#6B7280' },
    { groupCode: 'CHANGE_STATUS', code: 'SUBMITTED', label: 'Đã gửi xét duyệt', orderIndex: 2, color: '#6366F1' },
    { groupCode: 'CHANGE_STATUS', code: 'APPROVED', label: 'Đã phê duyệt', orderIndex: 3, color: '#16A34A' },
    { groupCode: 'CHANGE_STATUS', code: 'REJECTED', label: 'Bị từ chối', orderIndex: 4, color: '#DC2626' },
    { groupCode: 'CHANGE_STATUS', code: 'SCHEDULED', label: 'Đã lên lịch', orderIndex: 5, color: '#2563EB' },
    { groupCode: 'CHANGE_STATUS', code: 'IMPLEMENTING', label: 'Đang triển khai', orderIndex: 6, color: '#D97706' },
    { groupCode: 'CHANGE_STATUS', code: 'DONE', label: 'Hoàn thành', orderIndex: 7, color: '#16A34A' },
    { groupCode: 'CHANGE_STATUS', code: 'CANCELLED', label: 'Đã hủy', orderIndex: 8, color: '#6B7280' },

    // Risk level
    { groupCode: 'RISK_LEVEL', code: 'LOW', label: 'Thấp', orderIndex: 1, color: '#16A34A' },
    { groupCode: 'RISK_LEVEL', code: 'MEDIUM', label: 'Trung bình', orderIndex: 2, color: '#D97706' },
    { groupCode: 'RISK_LEVEL', code: 'HIGH', label: 'Cao', orderIndex: 3, color: '#EA580C' },
    { groupCode: 'RISK_LEVEL', code: 'CRITICAL', label: 'Cực cao', orderIndex: 4, color: '#DC2626' },

    // Category
    { groupCode: 'CATEGORY', code: 'CORE_BANKING', label: 'Core Banking', orderIndex: 1 },
    { groupCode: 'CATEGORY', code: 'MOBILE_BANKING', label: 'Mobile Banking', orderIndex: 2 },
    { groupCode: 'CATEGORY', code: 'INTERNET_BANKING', label: 'Internet Banking', orderIndex: 3 },
    { groupCode: 'CATEGORY', code: 'NETWORK', label: 'Hạ tầng mạng', orderIndex: 4 },
    { groupCode: 'CATEGORY', code: 'SERVER', label: 'Máy chủ / Ảo hóa', orderIndex: 5 },
    { groupCode: 'CATEGORY', code: 'DATABASE', label: 'Cơ sở dữ liệu', orderIndex: 6 },
    { groupCode: 'CATEGORY', code: 'SECURITY', label: 'Bảo mật', orderIndex: 7 },
    { groupCode: 'CATEGORY', code: 'OTHER', label: 'Khác', orderIndex: 8 },
  ];

  for (const lookup of lookups) {
    await prisma.lookupValue.upsert({
      where: { groupCode_code: { groupCode: lookup.groupCode, code: lookup.code } },
      update: { label: lookup.label, orderIndex: lookup.orderIndex, color: lookup.color ?? null },
      create: lookup,
    });
  }
}

// ============================================================
// 5. PRIORITY CONFIGS (ma tran impact x urgency)
// ============================================================
async function seedPriorityConfigs() {
  console.log('  -> Seeding priority configs...');

  const matrix = [
    { impactCode: 'HIGH', urgencyCode: 'HIGH', resultCode: 'P1' },
    { impactCode: 'HIGH', urgencyCode: 'MEDIUM', resultCode: 'P2' },
    { impactCode: 'HIGH', urgencyCode: 'LOW', resultCode: 'P3' },
    { impactCode: 'MEDIUM', urgencyCode: 'HIGH', resultCode: 'P2' },
    { impactCode: 'MEDIUM', urgencyCode: 'MEDIUM', resultCode: 'P3' },
    { impactCode: 'MEDIUM', urgencyCode: 'LOW', resultCode: 'P3' },
    { impactCode: 'LOW', urgencyCode: 'HIGH', resultCode: 'P3' },
    { impactCode: 'LOW', urgencyCode: 'MEDIUM', resultCode: 'P4' },
    { impactCode: 'LOW', urgencyCode: 'LOW', resultCode: 'P4' },
  ];

  for (const item of matrix) {
    await prisma.priorityConfig.upsert({
      where: { entityType_impactCode_urgencyCode: { entityType: 'INCIDENT', impactCode: item.impactCode, urgencyCode: item.urgencyCode } },
      update: { resultCode: item.resultCode },
      create: { entityType: 'INCIDENT', ...item },
    });
  }
}

// ============================================================
// 6. SLA RULES
// ============================================================
async function seedSlaRules() {
  console.log('  -> Seeding SLA rules...');

  const slaRules = [
    {
      priorityCode: 'P1',
      responseMinutes: 15,      // 15 phut
      resolutionMinutes: 240,   // 4 gio
      escalateAfterMinutes: 60, // 1 gio
      warningThresholdPct: 75,
    },
    {
      priorityCode: 'P2',
      responseMinutes: 30,
      resolutionMinutes: 480,   // 8 gio
      escalateAfterMinutes: 120,
      warningThresholdPct: 80,
    },
    {
      priorityCode: 'P3',
      responseMinutes: 120,     // 2 gio
      resolutionMinutes: 1440,  // 24 gio (gio lam viec)
      escalateAfterMinutes: 480,
      warningThresholdPct: 80,
    },
    {
      priorityCode: 'P4',
      responseMinutes: 480,     // 8 gio
      resolutionMinutes: 4320,  // 72 gio lam viec
      escalateAfterMinutes: 1440,
      warningThresholdPct: 85,
    },
  ];

  for (const rule of slaRules) {
    await prisma.slaRule.upsert({
      where: { entityType_priorityCode: { entityType: 'INCIDENT', priorityCode: rule.priorityCode } },
      update: rule,
      create: { entityType: 'INCIDENT', businessHoursOnly: true, ...rule },
    });
  }
}

// ============================================================
// 7. WORKFLOW CONFIGS
// ============================================================
async function seedWorkflowConfigs() {
  console.log('  -> Seeding workflow configs...');

  const incidentTransitions = [
    {
      fromStatus: 'NEW',
      toStatus: 'IN_PROGRESS',
      requiredPermission: 'incident:assign:all',
      label: 'Tiếp nhận & xử lý',
      notifyEventKey: 'INCIDENT_IN_PROGRESS',
    },
    {
      fromStatus: 'NEW',
      toStatus: 'ESCALATED',
      requiredPermission: 'incident:escalate:all',
      label: 'Leo thăng',
      notifyEventKey: 'INCIDENT_ESCALATED',
    },
    {
      fromStatus: 'IN_PROGRESS',
      toStatus: 'PENDING',
      requiredPermission: 'incident:update:all',
      label: 'Yêu cầu bổ sung thông tin',
      notifyEventKey: null,
    },
    {
      fromStatus: 'IN_PROGRESS',
      toStatus: 'ESCALATED',
      requiredPermission: 'incident:escalate:all',
      label: 'Leo thăng',
      notifyEventKey: 'INCIDENT_ESCALATED',
    },
    {
      fromStatus: 'IN_PROGRESS',
      toStatus: 'RESOLVED',
      requiredPermission: 'incident:resolve:all',
      label: 'Giải quyết',
      notifyEventKey: 'INCIDENT_RESOLVED',
    },
    {
      fromStatus: 'PENDING',
      toStatus: 'IN_PROGRESS',
      requiredPermission: 'incident:assign:all',
      label: 'Tiếp tục xử lý',
      notifyEventKey: null,
    },
    {
      fromStatus: 'PENDING',
      toStatus: 'ESCALATED',
      requiredPermission: 'incident:escalate:all',
      label: 'Leo thăng từ trạng thái chờ',
      notifyEventKey: 'INCIDENT_ESCALATED',
    },
    {
      fromStatus: 'PENDING',
      toStatus: 'CLOSED',
      requiredPermission: 'incident:close:all',
      label: 'Đóng vì không có phản hồi',
      notifyEventKey: null,
    },
    {
      fromStatus: 'ESCALATED',
      toStatus: 'IN_PROGRESS',
      requiredPermission: 'incident:assign:all',
      label: 'Re-assign xử lý',
      notifyEventKey: null,
    },
    {
      fromStatus: 'ESCALATED',
      toStatus: 'RESOLVED',
      requiredPermission: 'incident:resolve:all',
      label: 'Giải quyết',
      notifyEventKey: 'INCIDENT_RESOLVED',
    },
    {
      fromStatus: 'RESOLVED',
      toStatus: 'CLOSED',
      requiredPermission: 'incident:close:all',
      label: 'Đóng ticket',
      notifyEventKey: 'INCIDENT_CLOSED',
    },
    {
      fromStatus: 'RESOLVED',
      toStatus: 'IN_PROGRESS',
      requiredPermission: 'incident:update:all',
      label: 'Mở lại',
      notifyEventKey: 'INCIDENT_REOPENED',
    },
  ];

  for (const t of incidentTransitions) {
    await prisma.workflowConfig.upsert({
      where: { entityType_fromStatus_toStatus: { entityType: 'INCIDENT', fromStatus: t.fromStatus, toStatus: t.toStatus } },
      update: { requiredPermission: t.requiredPermission, label: t.label, notifyEventKey: t.notifyEventKey },
      create: { entityType: 'INCIDENT', ...t },
    });
  }

  const changeTransitions = [
    {
      fromStatus: 'DRAFT',
      toStatus: 'SUBMITTED',
      requiredPermission: 'change:submit:own',
      label: 'Gửi để xét duyệt',
      notifyEventKey: 'CHANGE_SUBMITTED',
    },
    {
      fromStatus: 'DRAFT',
      toStatus: 'CANCELLED',
      requiredPermission: 'change:update:own',
      label: 'Hủy',
      notifyEventKey: null,
    },
    {
      fromStatus: 'SUBMITTED',
      toStatus: 'APPROVED',
      requiredPermission: 'change:approve:all',
      label: 'Phê duyệt',
      conditionFn: 'change.min_approvals_met',
      notifyEventKey: 'CHANGE_APPROVED',
    },
    {
      fromStatus: 'SUBMITTED',
      toStatus: 'REJECTED',
      requiredPermission: 'change:reject:all',
      label: 'Từ chối',
      conditionFn: 'change.min_rejections_met',
      notifyEventKey: 'CHANGE_REJECTED',
    },
    {
      fromStatus: 'SUBMITTED',
      toStatus: 'SCHEDULED',
      requiredPermission: 'change:schedule:all',
      label: 'Lên lịch (STANDARD)',
      notifyEventKey: 'CHANGE_SCHEDULED',
    },
    {
      fromStatus: 'APPROVED',
      toStatus: 'SCHEDULED',
      requiredPermission: 'change:schedule:all',
      label: 'Lên lịch triển khai',
      notifyEventKey: 'CHANGE_SCHEDULED',
    },
    {
      fromStatus: 'APPROVED',
      toStatus: 'CANCELLED',
      requiredPermission: 'change:update:all',
      label: 'Hủy',
      notifyEventKey: null,
    },
    {
      fromStatus: 'SCHEDULED',
      toStatus: 'IMPLEMENTING',
      requiredPermission: 'change:implement:all',
      label: 'Bắt đầu triển khai',
      notifyEventKey: 'CHANGE_IMPLEMENTING',
    },
    {
      fromStatus: 'SCHEDULED',
      toStatus: 'CANCELLED',
      requiredPermission: 'change:update:all',
      label: 'Hủy',
      notifyEventKey: null,
    },
    {
      fromStatus: 'IMPLEMENTING',
      toStatus: 'DONE',
      requiredPermission: 'change:complete:all',
      label: 'Hoàn thành',
      notifyEventKey: 'CHANGE_DONE',
    },
    {
      fromStatus: 'IMPLEMENTING',
      toStatus: 'CANCELLED',
      requiredPermission: 'change:rollback:all',
      label: 'Rollback & Hủy',
      notifyEventKey: 'CHANGE_ROLLED_BACK',
    },
  ];

  for (const t of changeTransitions) {
    await prisma.workflowConfig.upsert({
      where: { entityType_fromStatus_toStatus: { entityType: 'CHANGE', fromStatus: t.fromStatus, toStatus: t.toStatus } },
      update: { requiredPermission: t.requiredPermission, label: t.label, notifyEventKey: t.notifyEventKey, conditionFn: t.conditionFn ?? null },
      create: {
        entityType: 'CHANGE',
        fromStatus: t.fromStatus,
        toStatus: t.toStatus,
        requiredPermission: t.requiredPermission,
        label: t.label ?? null,
        conditionFn: t.conditionFn ?? null,
        notifyEventKey: t.notifyEventKey ?? null,
      },
    });
  }
}

// ============================================================
// 8. APPROVAL CONFIGS
// ============================================================
async function seedApprovalConfigs() {
  console.log('  -> Seeding approval configs...');

  const configs = [
    {
      changeTypeCode: 'STANDARD',
      approverPermission: 'change:approve:all',
      minApprovals: 1,
      minRejections: 1,
      autoApprove: true,  // STANDARD tu dong approve
      timeoutHours: null,
      timeoutAction: null,
    },
    {
      changeTypeCode: 'NORMAL',
      approverPermission: 'change:approve:all',
      minApprovals: 3,
      minRejections: 3,
      autoApprove: false,
      timeoutHours: 72,
      timeoutAction: 'REJECT',
    },
    {
      changeTypeCode: 'EMERGENCY',
      approverPermission: 'change:approve:all',
      minApprovals: 1,
      minRejections: 2,
      autoApprove: false,
      timeoutHours: 4,
      timeoutAction: 'REJECT',
    },
  ];

  for (const config of configs) {
    await prisma.approvalConfig.upsert({
      where: { entityType_changeTypeCode: { entityType: 'CHANGE', changeTypeCode: config.changeTypeCode } },
      update: config,
      create: { entityType: 'CHANGE', ...config },
    });
  }
}

// ============================================================
// 9. NOTIFICATION TEMPLATES
// ============================================================
async function seedNotificationTemplates() {
  console.log('  -> Seeding notification templates...');

  const templates = [
    {
      code: 'INCIDENT_ASSIGNED_EMAIL',
      channel: 'EMAIL',
      subjectTemplate: '[{{ticket_no}}] Ticket đã được phân công cho bạn',
      bodyTemplate: 'Xin chào {{user_name}},\n\nTicket {{ticket_no}} - "{{title}}" đã được phân công cho bạn.\nĐộ ưu tiên: {{priority}}\nSLA hết hạn: {{sla_due}}\n\nVui lòng đăng nhập hệ thống để xử lý.',
    },
    {
      code: 'INCIDENT_ASSIGNED_INAPP',
      channel: 'IN_APP',
      subjectTemplate: null,
      bodyTemplate: 'Ticket {{ticket_no}} đã được phân công cho bạn',
    },
    {
      code: 'INCIDENT_SLA_WARNING_EMAIL',
      channel: 'EMAIL',
      subjectTemplate: '[CẢNH BÁO SLA] {{ticket_no}} sắp hết hạn',
      bodyTemplate: 'Ticket {{ticket_no}} - "{{title}}" sẽ vi phạm SLA trong {{minutes_remaining}} phút.\nVui lòng xử lý ngay.',
    },
    {
      code: 'INCIDENT_SLA_WARNING_INAPP',
      channel: 'IN_APP',
      subjectTemplate: null,
      bodyTemplate: 'Ticket {{ticket_no}} sắp vi phạm SLA (còn {{minutes_remaining}} phút)',
    },
    {
      code: 'INCIDENT_ESCALATED_EMAIL',
      channel: 'EMAIL',
      subjectTemplate: '[LEO THĂNG] {{ticket_no}} đã leo thăng',
      bodyTemplate: 'Ticket {{ticket_no}} - "{{title}}" đã được leo thăng.\nLý do: {{reason}}\nNhóm xử lý: {{assigned_group}}',
    },
    {
      code: 'INCIDENT_ESCALATED_INAPP',
      channel: 'IN_APP',
      subjectTemplate: null,
      bodyTemplate: 'Ticket {{ticket_no}} đã leo thăng lên nhóm của bạn',
    },
    {
      code: 'INCIDENT_RESOLVED_EMAIL',
      channel: 'EMAIL',
      subjectTemplate: '[ĐÃ GIẢI QUYẾT] {{ticket_no}}',
      bodyTemplate: 'Ticket {{ticket_no}} - "{{title}}" đã được giải quyết.\nGhi chú: {{resolution_note}}',
    },
    {
      code: 'CHANGE_APPROVAL_REQUIRED_EMAIL',
      channel: 'EMAIL',
      subjectTemplate: '[CAB] CR {{cr_no}} cần phê duyệt',
      bodyTemplate: 'CR {{cr_no}} - "{{title}}" cần bạn phê duyệt.\nLoại: {{change_type}}\nRủi ro: {{risk_level}}\nĐăng nhập hệ thống để xem xét và bỏ phiếu.',
    },
    {
      code: 'CHANGE_APPROVAL_REQUIRED_INAPP',
      channel: 'IN_APP',
      subjectTemplate: null,
      bodyTemplate: 'CR {{cr_no}} cần phê duyệt từ bạn',
    },
    {
      code: 'CHANGE_APPROVED_EMAIL',
      channel: 'EMAIL',
      subjectTemplate: '[ĐÃ DUYỆT] CR {{cr_no}} đã được phê duyệt',
      bodyTemplate: 'CR {{cr_no}} - "{{title}}" đã được phê duyệt. Vui lòng lên lịch triển khai.',
    },
    {
      code: 'CHANGE_REJECTED_EMAIL',
      channel: 'EMAIL',
      subjectTemplate: '[BỊ TỪ CHỐI] CR {{cr_no}} không được phê duyệt',
      bodyTemplate: 'CR {{cr_no}} - "{{title}}" bị từ chối. Vui lòng xem lại và chỉnh sửa.',
    },
    {
      code: 'CHANGE_SCHEDULED_EMAIL',
      channel: 'EMAIL',
      subjectTemplate: '[ĐÃ LÊN LỊCH] CR {{cr_no}} sẽ triển khai lúc {{scheduled_at}}',
      bodyTemplate: 'CR {{cr_no}} đã được lên lịch triển khai vào {{scheduled_at}}. Các bộ phận liên quan chuẩn bị.',
    },
  ];

  for (const tmpl of templates) {
    await prisma.notificationTemplate.upsert({
      where: { code: tmpl.code },
      update: tmpl,
      create: tmpl,
    });
  }
}

// ============================================================
// 10. NOTIFICATION RULES
// ============================================================
async function seedNotificationRules() {
  console.log('  -> Seeding notification rules...');

  const rules = [
    // Incident assigned -> gửi cho assigned user
    { eventCode: 'INCIDENT_IN_PROGRESS', recipientPermission: 'incident:read:group', channel: 'IN_APP', templateCode: 'INCIDENT_ASSIGNED_INAPP' },
    { eventCode: 'INCIDENT_IN_PROGRESS', recipientPermission: 'incident:read:group', channel: 'EMAIL', templateCode: 'INCIDENT_ASSIGNED_EMAIL' },
    // SLA warning
    { eventCode: 'INCIDENT_SLA_WARNING', recipientPermission: 'incident:resolve:all', channel: 'IN_APP', templateCode: 'INCIDENT_SLA_WARNING_INAPP' },
    { eventCode: 'INCIDENT_SLA_WARNING', recipientPermission: 'incident:resolve:all', channel: 'EMAIL', templateCode: 'INCIDENT_SLA_WARNING_EMAIL' },
    // Escalation
    { eventCode: 'INCIDENT_ESCALATED', recipientPermission: 'incident:escalate:all', channel: 'IN_APP', templateCode: 'INCIDENT_ESCALATED_INAPP' },
    { eventCode: 'INCIDENT_ESCALATED', recipientPermission: 'incident:escalate:all', channel: 'EMAIL', templateCode: 'INCIDENT_ESCALATED_EMAIL' },
    // Resolved
    { eventCode: 'INCIDENT_RESOLVED', recipientPermission: 'incident:read:all', channel: 'EMAIL', templateCode: 'INCIDENT_RESOLVED_EMAIL' },
    // Change approval required
    { eventCode: 'CHANGE_SUBMITTED', recipientPermission: 'change:approve:all', channel: 'IN_APP', templateCode: 'CHANGE_APPROVAL_REQUIRED_INAPP' },
    { eventCode: 'CHANGE_SUBMITTED', recipientPermission: 'change:approve:all', channel: 'EMAIL', templateCode: 'CHANGE_APPROVAL_REQUIRED_EMAIL' },
    // Change approved/rejected
    { eventCode: 'CHANGE_APPROVED', recipientPermission: 'change:schedule:all', channel: 'EMAIL', templateCode: 'CHANGE_APPROVED_EMAIL' },
    { eventCode: 'CHANGE_REJECTED', recipientPermission: 'change:update:own', channel: 'EMAIL', templateCode: 'CHANGE_REJECTED_EMAIL' },
    // Change scheduled
    { eventCode: 'CHANGE_SCHEDULED', recipientPermission: 'change:implement:all', channel: 'EMAIL', templateCode: 'CHANGE_SCHEDULED_EMAIL' },
  ];

  // Xoá hết rồi insert mới để tránh duplicate key
  await prisma.notificationRule.deleteMany();
  await prisma.notificationRule.createMany({ data: rules });
}

// ============================================================
// 11. SYSTEM CONFIGS
// ============================================================
async function seedSystemConfigs() {
  console.log('  -> Seeding system configs...');

  const configs = [
    { key: 'DEFAULT_PRIORITY', value: 'P4', description: 'Độ ưu tiên mặc định khi không tìm thấy trong ma trận' },
    { key: 'SLA_CHECK_INTERVAL_MINUTES', value: '5', description: 'Tần suất kiểm tra SLA (phút)' },
    { key: 'AUTO_CLOSE_AFTER_HOURS', value: '24', description: 'Tự động đóng ticket đã giải quyết sau X giờ không có phản hồi' },
    { key: 'MAX_ATTACHMENT_SIZE_MB', value: '10', description: 'Kích thước file đính kèm tối đa (MB)' },
    { key: 'TICKET_PREFIX_INCIDENT', value: 'INC', description: 'Prefix mã ticket sự cố' },
    { key: 'TICKET_PREFIX_CHANGE', value: 'CR', description: 'Prefix mã yêu cầu thay đổi' },
    { key: 'TICKET_YEAR_FORMAT', value: 'YYYY', description: 'Định dạng năm trong mã ticket' },
    { key: 'NOTIFICATION_EMAIL_FROM', value: 'noreply@bank.com', description: 'Email gửi đi' },
    { key: 'PAGINATION_DEFAULT_SIZE', value: '20', description: 'Số bản ghi mặc định mỗi trang' },
    { key: 'PAGINATION_MAX_SIZE', value: '100', description: 'Số bản ghi tối đa mỗi trang' },
  ];

  for (const config of configs) {
    await prisma.systemConfig.upsert({
      where: { key: config.key },
      update: { value: config.value, description: config.description },
      create: config,
    });
  }
}

// ============================================================
// 12. ORG UNITS
// ============================================================
async function seedOrgUnits() {
  console.log('  -> Seeding org units...');

  // ── Nhóm IT xử lý (IT Support Teams) ──────────────────────────
  const itDivision = await prisma.orgUnit.upsert({
    where: { code: 'it_division' },
    update: { name: 'Trung tâm Công nghệ thông tin', level: 0 },
    create: { code: 'it_division', name: 'Trung tâm Công nghệ thông tin', level: 0 },
  });

  const serviceDesk = await prisma.orgUnit.upsert({
    where: { code: 'service_desk' },
    update: { name: 'Phòng Hỗ trợ Dịch vụ (Service Desk)', level: 1, parentId: itDivision.id },
    create: { code: 'service_desk', name: 'Phòng Hỗ trợ Dịch vụ (Service Desk)', level: 1, parentId: itDivision.id },
  });

  await prisma.orgUnit.upsert({
    where: { code: 'core_banking_team' },
    update: { name: 'Tổ Core Banking & Thanh toán', level: 2, parentId: itDivision.id },
    create: { code: 'core_banking_team', name: 'Tổ Core Banking & Thanh toán', level: 2, parentId: itDivision.id },
  });

  await prisma.orgUnit.upsert({
    where: { code: 'mobile_banking_team' },
    update: { name: 'Tổ Mobile & Internet Banking', level: 2, parentId: itDivision.id },
    create: { code: 'mobile_banking_team', name: 'Tổ Mobile & Internet Banking', level: 2, parentId: itDivision.id },
  });

  await prisma.orgUnit.upsert({
    where: { code: 'network_team' },
    update: { name: 'Tổ Hạ tầng Mạng & Bảo mật', level: 2, parentId: itDivision.id },
    create: { code: 'network_team', name: 'Tổ Hạ tầng Mạng & Bảo mật', level: 2, parentId: itDivision.id },
  });

  await prisma.orgUnit.upsert({
    where: { code: 'server_team' },
    update: { name: 'Tổ Máy chủ & Hệ thống', level: 2, parentId: itDivision.id },
    create: { code: 'server_team', name: 'Tổ Máy chủ & Hệ thống', level: 2, parentId: itDivision.id },
  });

  await prisma.orgUnit.upsert({
    where: { code: 'database_team' },
    update: { name: 'Tổ Cơ sở Dữ liệu', level: 2, parentId: itDivision.id },
    create: { code: 'database_team', name: 'Tổ Cơ sở Dữ liệu', level: 2, parentId: itDivision.id },
  });

  // ── Chi nhánh ngân hàng (Bank Branches) ───────────────────────
  // Hội Sở Chính
  const hoiSo = await prisma.orgUnit.upsert({
    where: { code: 'hoi_so_chinh' },
    update: { name: 'Hội Sở Chính', level: 0 },
    create: { code: 'hoi_so_chinh', name: 'Hội Sở Chính', level: 0 },
  });

  await prisma.orgUnit.upsert({
    where: { code: 'cn_ha_noi' },
    update: { name: 'Chi nhánh Hà Nội', level: 1, parentId: hoiSo.id },
    create: { code: 'cn_ha_noi', name: 'Chi nhánh Hà Nội', level: 1, parentId: hoiSo.id },
  });

  await prisma.orgUnit.upsert({
    where: { code: 'cn_hcm' },
    update: { name: 'Chi nhánh TP. Hồ Chí Minh', level: 1, parentId: hoiSo.id },
    create: { code: 'cn_hcm', name: 'Chi nhánh TP. Hồ Chí Minh', level: 1, parentId: hoiSo.id },
  });

  await prisma.orgUnit.upsert({
    where: { code: 'cn_da_nang' },
    update: { name: 'Chi nhánh Đà Nẵng', level: 1, parentId: hoiSo.id },
    create: { code: 'cn_da_nang', name: 'Chi nhánh Đà Nẵng', level: 1, parentId: hoiSo.id },
  });

  await prisma.orgUnit.upsert({
    where: { code: 'cn_can_tho' },
    update: { name: 'Chi nhánh Cần Thơ', level: 1, parentId: hoiSo.id },
    create: { code: 'cn_can_tho', name: 'Chi nhánh Cần Thơ', level: 1, parentId: hoiSo.id },
  });

  await prisma.orgUnit.upsert({
    where: { code: 'cn_hai_phong' },
    update: { name: 'Chi nhánh Hải Phòng', level: 1, parentId: hoiSo.id },
    create: { code: 'cn_hai_phong', name: 'Chi nhánh Hải Phòng', level: 1, parentId: hoiSo.id },
  });

  // Dùng cho management / IT division head
  const management = await prisma.orgUnit.upsert({
    where: { code: 'management' },
    update: { name: 'Ban Giám đốc', level: 0 },
    create: { code: 'management', name: 'Ban Giám đốc', level: 0 },
  });

  return { management, serviceDesk, itDivision, hoiSo };
}

// ============================================================
// 13. USERS
// ============================================================
async function seedUsers() {
  console.log('  -> Seeding users...');

  const orgUnits = await prisma.orgUnit.findMany();
  const roles = await prisma.role.findMany();

  const findOrg = (code: string) => orgUnits.find((o) => o.code === code);
  const findRole = (code: string) => roles.find((r) => r.code === code);

  const users = [
    // ── Quản lý IT & Admin ──────────────────────────────────────
    {
      email: 'admin@bank.com',
      fullName: 'Nguyễn Quản Trị Hệ Thống',
      orgCode: 'it_division',
      roleCode: 'admin',
      password: 'Admin@123456',
    },
    {
      email: 'inc.manager@bank.com',
      fullName: 'Trần Minh Quản Lý Sự Cố',
      orgCode: 'it_division',
      roleCode: 'incident_manager',
      password: 'Manager@123456',
    },
    {
      email: 'chg.manager@bank.com',
      fullName: 'Lê Thị Quản Lý Thay Đổi',
      orgCode: 'it_division',
      roleCode: 'change_manager',
      password: 'Manager@123456',
    },
    // ── CAB Members (Hội đồng phê duyệt) ───────────────────────
    {
      email: 'cab1@bank.com',
      fullName: 'Phạm Văn CAB Viên 1',
      orgCode: 'management',
      roleCode: 'cab_member',
      password: 'Cab@123456',
    },
    {
      email: 'cab2@bank.com',
      fullName: 'Hoàng Thị CAB Viên 2',
      orgCode: 'cn_ha_noi',
      roleCode: 'cab_member',
      password: 'Cab@123456',
    },
    {
      email: 'cab3@bank.com',
      fullName: 'Vũ Minh CAB Viên 3',
      orgCode: 'cn_hcm',
      roleCode: 'cab_member',
      password: 'Cab@123456',
    },
    // ── L1 Agents (Service Desk) ────────────────────────────────
    {
      email: 'l1.agent1@bank.com',
      fullName: 'Nguyễn Văn Hỗ Trợ L1',
      orgCode: 'service_desk',
      roleCode: 'l1_agent',
      password: 'Agent@123456',
    },
    {
      email: 'l1.agent2@bank.com',
      fullName: 'Trần Thị Hỗ Trợ L1',
      orgCode: 'service_desk',
      roleCode: 'l1_agent',
      password: 'Agent@123456',
    },
    // ── L2 Agents (Chuyên gia) ──────────────────────────────────
    {
      email: 'l2.core@bank.com',
      fullName: 'Lê Văn Chuyên Gia Core Banking',
      orgCode: 'core_banking_team',
      roleCode: 'l2_agent',
      password: 'Agent@123456',
    },
    {
      email: 'l2.network@bank.com',
      fullName: 'Phạm Thị Chuyên Gia Mạng',
      orgCode: 'network_team',
      roleCode: 'l2_agent',
      password: 'Agent@123456',
    },
    // ── Knowledge Reviewer ─────────────────────────────────────
    {
      email: 'km.reviewer@bank.com',
      fullName: 'Nguyễn Thị Biên Tập Tri Thức',
      orgCode: 'it_division',
      roleCode: 'knowledge_reviewer',
      password: 'Review@123456',
    },
    // ── Người dùng nghiệp vụ (từ các chi nhánh) ────────────────
    {
      email: 'viewer@bank.com',
      fullName: 'Nguyễn Thị Nghiệp Vụ HN',
      orgCode: 'cn_ha_noi',
      roleCode: 'viewer',
      password: 'Viewer@123456',
    },
    // ── End Users (người dùng cuối mở ticket) ──────────────────
    {
      email: 'user.hcm@bank.com',
      fullName: 'Trần Văn Nghiệp Vụ HCM',
      orgCode: 'cn_hcm',
      roleCode: 'end_user',
      password: 'User@123456',
    },
    {
      email: 'user.danang@bank.com',
      fullName: 'Lê Thị Nghiệp Vụ ĐN',
      orgCode: 'cn_da_nang',
      roleCode: 'end_user',
      password: 'User@123456',
    },
    {
      email: 'user.hoiso@bank.com',
      fullName: 'Phạm Minh Nghiệp Vụ Hội Sở',
      orgCode: 'hoi_so_chinh',
      roleCode: 'end_user',
      password: 'User@123456',
    },
  ];

  for (const userData of users) {
    const passwordHash = await bcrypt.hash(userData.password, 12);
    const org = findOrg(userData.orgCode);
    const role = findRole(userData.roleCode);

    const user = await prisma.user.upsert({
      where: { email: userData.email },
      update: { fullName: userData.fullName, orgUnitId: org?.id },
      create: {
        email: userData.email,
        passwordHash,
        fullName: userData.fullName,
        orgUnitId: org?.id ?? null,
      },
    });

    if (role) {
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: role.id } },
        update: {},
        create: { userId: user.id, roleId: role.id },
      });
    }

    console.log(`    + User: ${userData.email} (${userData.roleCode})`);
  }
}

// ============================================================
// 14. ASSIGNMENT GROUPS
// ============================================================
async function seedAssignmentGroups() {
  console.log('  -> Seeding assignment groups...');

  const users = await prisma.user.findMany({ select: { id: true, email: true } });
  const findUser = (email: string) => users.find((u) => u.email === email);

  const groups = [
    {
      code: 'SD_L1',
      name: 'Nhóm Hỗ trợ Tuyến 1 (L1)',
      description: 'Xử lý các sự cố cơ bản, tiếp nhận và phân loại ticket',
      email: 'sd-l1@bank.com',
      members: [
        { email: 'l1.agent1@bank.com', role: 'LEAD' },
        { email: 'l1.agent2@bank.com', role: 'MEMBER' },
      ],
    },
    {
      code: 'SD_L2_CORE',
      name: 'Nhóm Chuyên Gia Core Banking',
      description: 'Xử lý sự cố hệ thống Core Banking, SWIFT, thanh toán',
      email: 'sd-core@bank.com',
      members: [
        { email: 'l2.core@bank.com', role: 'LEAD' },
      ],
    },
    {
      code: 'SD_L2_NETWORK',
      name: 'Nhóm Hạ Tầng Mạng',
      description: 'Xử lý sự cố mạng, VPN, tường lửa, kết nối',
      email: 'sd-network@bank.com',
      members: [
        { email: 'l2.network@bank.com', role: 'LEAD' },
      ],
    },
    {
      code: 'INCIDENT_MGT',
      name: 'Nhóm Quản Lý Sự Cố',
      description: 'Quản lý, giám sát và leo thang sự cố nghiêm trọng',
      email: 'incident-mgt@bank.com',
      members: [
        { email: 'inc.manager@bank.com', role: 'LEAD' },
        { email: 'admin@bank.com', role: 'MEMBER' },
      ],
    },
  ];

  for (const g of groups) {
    const group = await prisma.assignmentGroup.upsert({
      where: { code: g.code },
      update: { name: g.name, description: g.description, email: g.email },
      create: { code: g.code, name: g.name, description: g.description, email: g.email },
    });

    for (const m of g.members) {
      const user = findUser(m.email);
      if (!user) continue;
      await prisma.assignmentGroupMember.upsert({
        where: { groupId_userId: { groupId: group.id, userId: user.id } },
        update: { role: m.role },
        create: { groupId: group.id, userId: user.id, role: m.role },
      });
    }

    console.log(`    + Group: ${g.name} (${g.members.length} thành viên)`);
  }
}

// ============================================================
// 15. KNOWLEDGE BASE
// ============================================================
async function seedKnowledge() {
  console.log('  -> Seeding knowledge base...');

  const admin = await prisma.user.findUnique({ where: { email: 'admin@bank.com' } });
  if (!admin) return;

  const categories = [
    { name: 'Hướng dẫn sử dụng', description: 'Tài liệu hướng dẫn cho người dùng cuối', icon: 'BookOpen', orderIndex: 1 },
    { name: 'Xử lý sự cố', description: 'Hướng dẫn khắc phục các lỗi thường gặp', icon: 'Wrench', orderIndex: 2 },
    { name: 'Chính sách & Quy trình', description: 'Tài liệu quy trình và chính sách nội bộ', icon: 'FileText', orderIndex: 3 },
    { name: 'Known Errors', description: 'Các lỗi đã biết và cách xử lý tạm thời', icon: 'Bug', orderIndex: 4 },
    { name: 'FAQ', description: 'Câu hỏi thường gặp', icon: 'HelpCircle', orderIndex: 5 },
  ];

  const createdCats: Record<string, string> = {};
  for (const cat of categories) {
    const existing = await prisma.knowledgeCategory.findFirst({ where: { name: cat.name } });
    if (!existing) {
      const created = await prisma.knowledgeCategory.create({ data: cat });
      createdCats[cat.name] = created.id;
    } else {
      createdCats[cat.name] = existing.id;
    }
  }

  const articles = [
    {
      articleNo: 'KB-2026-0001',
      title: 'Cách đặt lại mật khẩu tài khoản ngân hàng',
      summary: 'Hướng dẫn từng bước để người dùng tự đặt lại mật khẩu khi quên hoặc bị khoá tài khoản.',
      content: `## Đặt lại mật khẩu tài khoản

### Vấn đề
Người dùng không thể đăng nhập do quên mật khẩu hoặc tài khoản bị khoá sau nhiều lần nhập sai.

### Giải pháp

#### Bước 1: Truy cập trang đăng nhập
Mở trình duyệt và truy cập địa chỉ: **https://portal.bank.internal**

#### Bước 2: Nhấn "Quên mật khẩu"
Tìm liên kết **"Quên mật khẩu?"** ngay bên dưới ô nhập mật khẩu.

#### Bước 3: Xác minh danh tính
- Nhập địa chỉ email đã đăng ký
- Kiểm tra hộp thư đến để nhận mã OTP (có hiệu lực trong **10 phút**)

#### Bước 4: Đặt mật khẩu mới
Mật khẩu mới phải đáp ứng yêu cầu:
- Ít nhất **8 ký tự**
- Có chữ hoa, chữ thường, số và ký tự đặc biệt
- Không trùng với 3 mật khẩu gần nhất

### Lưu ý
> Nếu không nhận được email sau 5 phút, hãy kiểm tra thư mục **Spam/Junk** hoặc liên hệ bộ phận hỗ trợ.

### Liên hệ hỗ trợ
Nếu vẫn không thể đặt lại mật khẩu, mở ticket tại ITSM hoặc gọi: **1900-xxxx**
`,
      type: 'HOW_TO',
      tags: ['mật khẩu', 'đăng nhập', 'tài khoản', 'bảo mật'],
      categoryName: 'Hướng dẫn sử dụng',
      status: 'PUBLISHED',
    },
    {
      articleNo: 'KB-2026-0002',
      title: 'Lỗi "Không thể kết nối VPN" — Hướng dẫn xử lý',
      summary: 'Các bước chẩn đoán và khắc phục lỗi không kết nối được VPN cho nhân viên làm việc từ xa.',
      content: `## Lỗi không kết nối VPN

### Triệu chứng
- Phần mềm VPN báo lỗi "Connection timeout" hoặc "Unable to reach server"
- Kết nối VPN thành công nhưng không truy cập được tài nguyên nội bộ

### Nguyên nhân thường gặp
1. Cấu hình DNS bị sai sau khi cập nhật Windows
2. Firewall cục bộ chặn cổng VPN (UDP 1194, TCP 443)
3. Chứng chỉ VPN hết hạn
4. Phần mềm VPN cũ, cần nâng cấp

### Các bước xử lý

#### Kiểm tra 1: Kết nối Internet
\`\`\`
ping 8.8.8.8
\`\`\`
Nếu không phản hồi → kiểm tra kết nối mạng vật lý/WiFi trước.

#### Kiểm tra 2: Flush DNS
\`\`\`cmd
ipconfig /flushdns
ipconfig /registerdns
\`\`\`

#### Kiểm tra 3: Tắt Firewall tạm thời
Tắt Windows Defender Firewall và thử kết nối lại. Nếu thành công → thêm exception cho ứng dụng VPN.

#### Kiểm tra 4: Cài lại phần mềm VPN
Tải phiên bản mới nhất từ: **\\\\fileserver\\software\\vpn-client**

### Known Issue
Bản Windows 11 23H2 có lỗi xung đột với VPN client phiên bản < 5.0. **Giải pháp**: nâng cấp VPN client lên v5.2+.
`,
      type: 'TROUBLESHOOT',
      tags: ['VPN', 'mạng', 'kết nối', 'làm việc từ xa'],
      categoryName: 'Xử lý sự cố',
      status: 'PUBLISHED',
    },
    {
      articleNo: 'KB-2026-0003',
      title: 'Quy trình phê duyệt yêu cầu thay đổi (Change Management)',
      summary: 'Mô tả chi tiết quy trình từ khi tạo CR đến khi triển khai, bao gồm vai trò và thời hạn phê duyệt.',
      content: `## Quy trình Change Management

### Tổng quan
Mọi thay đổi đối với hệ thống sản xuất đều phải tuân theo quy trình Change Management để đảm bảo kiểm soát rủi ro.

### Phân loại thay đổi

| Loại | Mô tả | Phê duyệt |
|------|-------|-----------|
| **STANDARD** | Thay đổi định kỳ đã được tiền phê duyệt | Tự động |
| **NORMAL** | Thay đổi thông thường, cần CAB duyệt | CAB (3+ phiếu) |
| **EMERGENCY** | Khẩn cấp, cần xử lý ngay | Change Manager |

### Quy trình thực hiện

\`\`\`
Tạo CR → Gửi phê duyệt → CAB bỏ phiếu → Lên lịch → Triển khai → Hoàn thành
\`\`\`

### SLA phê duyệt
- **STANDARD**: Tự động phê duyệt, không cần chờ
- **NORMAL**: CAB phải bỏ phiếu trong vòng **5 ngày làm việc**
- **EMERGENCY**: Change Manager phê duyệt trong **2 giờ**

### Vai trò và trách nhiệm
- **Change Requester**: Tạo và mô tả yêu cầu
- **Change Manager**: Điều phối quy trình, phê duyệt EMERGENCY
- **CAB Member**: Bỏ phiếu cho NORMAL/EMERGENCY changes
`,
      type: 'POLICY',
      tags: ['change management', 'quy trình', 'CAB', 'phê duyệt'],
      categoryName: 'Chính sách & Quy trình',
      status: 'PUBLISHED',
    },
  ];

  for (const art of articles) {
    const existing = await prisma.knowledgeArticle.findUnique({ where: { articleNo: art.articleNo } });
    if (existing) continue;

    const catId = createdCats[art.categoryName];
    await prisma.knowledgeArticle.create({
      data: {
        articleNo:   art.articleNo,
        title:       art.title,
        summary:     art.summary,
        content:     art.content,
        type:        art.type,
        tags:        art.tags,
        categoryId:  catId,
        authorId:    admin.id,
        status:      art.status,
        publishedAt: art.status === 'PUBLISHED' ? new Date() : null,
      },
    });
    console.log(`    + Article: ${art.articleNo} — ${art.title}`);
  }
}

main()
  .catch((e) => {
    console.error('❌ Seed thất bại:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
