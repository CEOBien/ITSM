# Mini ITSM System — Tài liệu vận hành

Hệ thống quản lý sự cố (Incident Management), yêu cầu thay đổi (Change Management) và tri thức (Knowledge Management) IT cho ngân hàng.

---

## Mục lục

1. [Lý do chọn công nghệ](#lý-do-chọn-công-nghệ)
2. [Kiến trúc tổng quan](#kiến-trúc-tổng-quan)
3. [Cấu trúc dự án chi tiết](#cấu-trúc-dự-án-chi-tiết)
4. [Tài khoản demo](#tài-khoản-demo)
5. [Luồng 1 — Incident Management](#luồng-1--incident-management)
6. [Luồng 2 — Change Management](#luồng-2--change-management)
7. [Luồng 3 — Knowledge Management](#luồng-3--knowledge-management)
8. [Cài đặt & khởi động](#cài-đặt--khởi-động)
9. [API Endpoints chính](#api-endpoints-chính)

---

## Lý do chọn công nghệ

### Backend — NestJS v11 + TypeScript

| Công nghệ | Lý do chọn |
|---|---|
| **NestJS v11** | Framework opinionated cho Node.js — có sẵn DI container, module system, decorators. Phù hợp với hệ thống enterprise cần rõ ràng boundary giữa các layer. Cộng đồng lớn, tài liệu tốt |
| **TypeScript strict** | Bắt lỗi type tại compile time, tránh `undefined is not a function` lúc runtime. Bắt buộc khi hệ thống có nhiều developer cùng làm |
| **Prisma v7 + PostgreSQL** | Prisma cho type-safe query với auto-generated client từ schema — không cần viết SQL thô, migration có version control. PostgreSQL là RDBMS mạnh nhất cho ITSM vì cần ACID transaction (ví dụ: chuyển trạng thái ticket + ghi audit log trong cùng 1 transaction) |
| **BullMQ + Redis** | Queue job cho SLA scheduler (kiểm tra vi phạm mỗi 5 phút), gửi email async. Tránh block HTTP request khi gửi notification |
| **EventEmitter2** | Decoupling giữa modules — `IncidentService` emit event, `NotificationService` lắng nghe và xử lý độc lập. Không import service của nhau → dễ test, dễ mở rộng |
| **Passport.js + JWT** | Chuẩn industry cho authentication. Access token (15 phút) + Refresh token (7 ngày) — bảo mật cao, stateless |
| **class-validator + class-transformer** | Validate DTO tại tầng controller, không để data sai vào service layer. Auto-transform type (string → number, string → Date) |
| **Swagger/OpenAPI** | Auto-generate API docs từ decorators — không cần viết docs tay, luôn đồng bộ với code |

### Frontend — Next.js 15 + React 19

| Công nghệ | Lý do chọn |
|---|---|
| **Next.js 15 App Router** | Server Component + Client Component hybrid — trang static render ở server (SEO, performance), trang dynamic (`force-dynamic`) render ở client. File-based routing đơn giản hơn React Router |
| **React 19** | Phiên bản mới nhất với Concurrent features, cải thiện performance rendering |
| **TailwindCSS v4** | Utility-first CSS — không cần đặt tên class, responsive built-in, bundle nhỏ vì chỉ generate class thực sự dùng |
| **shadcn/ui** | Component library build trên Radix UI (accessible) + Tailwind. Không phải dependency — copy code vào project, tự customize hoàn toàn. Không bị lock-in vendor |
| **React Query (TanStack Query v5)** | Server state management — tự động cache, background refetch, stale-while-revalidate. Tránh viết boilerplate `useState(loading) + useEffect(fetch)` |
| **Zustand v5** | Client state (auth, UI state) — API đơn giản hơn Redux, không cần Provider wrapper. Có `persist` middleware lưu auth vào localStorage |
| **React Hook Form + Zod** | Form state management kết hợp schema validation. Zod validate ở cả frontend (UX) và backend (bảo mật) — single source of truth cho validation rules |
| **Axios** | HTTP client với interceptor — tự động attach Bearer token, tự động refresh token khi 401, global error handling |
| **date-fns** | Thư viện xử lý date/time nhẹ hơn moment.js, tree-shakeable |
| **Recharts** | Chart library cho dashboard — SVG-based, React-friendly |
| **react-markdown + remark-gfm** | Render nội dung Markdown cho Knowledge Base với GitHub Flavored Markdown (table, code block, task list) |
| **Sonner** | Toast notification đẹp, nhẹ, không cần setup context |
| **Lucide React** | Icon library với 1000+ icons, tree-shakeable, consistent design |

---

## Kiến trúc tổng quan

### Sơ đồ tổng thể

```
┌──────────────────────────────────────────────────────────────┐
│  PRESENTATION LAYER — Next.js 15 App Router (Port 3000)      │
│                                                              │
│  (auth)/login          — Trang đăng nhập                     │
│  (dashboard)/          — Dashboard tổng quan                 │
│  (dashboard)/incidents — Danh sách / Chi tiết / Tạo mới IM   │
│  (dashboard)/changes   — Danh sách / Chi tiết / Tạo mới CM   │
│  (dashboard)/knowledge — Danh sách / Chi tiết / Soạn bài KM  │
│  (dashboard)/admin     — Cấu hình SLA, Workflow, RBAC, Users │
└──────────────────────────────┬───────────────────────────────┘
                               │ HTTP REST (Axios + JWT Bearer)
                               │ WebSocket (Socket.io — thông báo realtime)
┌──────────────────────────────▼───────────────────────────────┐
│  APPLICATION LAYER — NestJS Modules (Port 4000)              │
│                                                              │
│  AuthModule     — JWT login/refresh, /auth/me                │
│  IncidentModule — CRUD, transition, resolve, comment         │
│  ChangeModule   — CRUD, submit, vote, schedule, implement    │
│  KnowledgeModule— CRUD, transition DRAFT→REVIEW→PUBLISHED    │
│  DashboardModule— Thống kê tổng hợp                         │
│  AdminModule    — Config SLA, Workflow, RBAC, Users          │
│  AuditLogModule — Lịch sử thao tác (ai làm gì lúc nào)      │
│  NotificationModule — Gửi in-app + email theo event          │
└──────────────────────────────┬───────────────────────────────┘
                               │ inject via DI
┌──────────────────────────────▼───────────────────────────────┐
│  DOMAIN LAYER — Business Rules (đọc từ DB, không hardcode)   │
│                                                              │
│  WorkflowService   — Kiểm tra transition hợp lệ từ DB       │
│  SlaService        — Tính deadline, kiểm tra vi phạm        │
│  ApprovalService   — Tổng hợp phiếu CAB, kết luận approve   │
│  PermissionService — RBAC: getUserPermissions(), can()       │
│  PriorityService   — Ma trận Impact × Urgency → Priority    │
│  SystemConfigService — Đọc config từ bảng system_configs    │
└──────────────────────────────┬───────────────────────────────┘
                               │
┌──────────────────────────────▼───────────────────────────────┐
│  INFRASTRUCTURE LAYER                                        │
│                                                              │
│  PrismaService    — PostgreSQL ORM, connection pooling       │
│  CacheService     — Redis (fallback in-memory cho dev)       │
│  MailService      — NodeMailer (SMTP), template rendering    │
│  QueueModule      — BullMQ: SLA checker job mỗi 5 phút      │
│  EventsGateway    — Socket.io WebSocket gateway              │
└──────────────────────────────┬───────────────────────────────┘
                               │
┌──────────────────────────────▼───────────────────────────────┐
│  DATA LAYER                                                  │
│  PostgreSQL 15 — Dữ liệu chính (incidents, changes, users...)│
│  Redis 7        — Permission cache (TTL 5 phút), job queue   │
└──────────────────────────────────────────────────────────────┘
```

### Nguyên tắc thiết kế cốt lõi

| Nguyên tắc | Mô tả | Ví dụ |
|---|---|---|
| **Config-driven** | Mọi giá trị nghiệp vụ lưu DB — thay đổi không cần deploy lại | SLA threshold, workflow transitions, approval policy đều trong DB |
| **Event-driven** | Side effects qua `EventEmitter2` — modules không gọi trực tiếp nhau | `IncidentService` emit `incident.resolved` → `NotificationService` lắng nghe và gửi email |
| **RBAC động** | Quyền đọc từ DB, cache 5 phút. Admin sửa quyền không cần restart | Thêm permission mới → admin gán cho role → có hiệu lực ngay sau 5 phút |
| **Single source of truth** | Business rule chỉ định nghĩa 1 nơi (DB), không duplicate trong code | Workflow state machine ở bảng `workflow_configs`, không trong code |

---

## Cấu trúc dự án chi tiết

```
ITSM/
├── backend/                          # NestJS API Server
│   ├── prisma/
│   │   ├── schema.prisma             # Database schema — nguồn sự thật duy nhất cho DB
│   │   ├── migrations/               # Version control cho DB schema
│   │   └── seed.ts                   # Dữ liệu khởi tạo: roles, permissions, users, configs
│   │
│   └── src/
│       ├── main.ts                   # Entry point: khởi tạo NestJS app, global pipes, Swagger
│       ├── app.module.ts             # Root module: import tất cả modules
│       │
│       ├── common/                   # Shared utilities dùng chung toàn app
│       │   ├── decorators/
│       │   │   ├── current-user.decorator.ts    # @CurrentUser() — extract user từ JWT request
│       │   │   ├── public.decorator.ts          # @Public() — bỏ qua JWT guard (login endpoint)
│       │   │   └── require-permission.decorator.ts  # @RequirePermission('incident','read')
│       │   ├── dto/
│       │   │   └── pagination.dto.ts            # PaginationDto, PaginatedResponse<T> generic
│       │   ├── filters/
│       │   │   └── global-exception.filter.ts   # Bắt mọi exception → format JSON thống nhất
│       │   ├── guards/
│       │   │   ├── jwt-auth.guard.ts            # Global guard: verify JWT trên mọi request
│       │   │   └── permission.guard.ts          # Check @RequirePermission trước khi vào controller
│       │   └── interceptors/
│       │       └── response.interceptor.ts      # Wrap response: { success, data, timestamp }
│       │
│       ├── domain/                   # Business logic thuần — không phụ thuộc HTTP/DB
│       │   ├── approval/
│       │   │   └── approval.service.ts          # Tổng hợp phiếu CAB, kiểm tra min_approvals
│       │   ├── config/
│       │   │   └── system-config.service.ts     # Đọc key-value từ bảng system_configs (Global module)
│       │   ├── permission/
│       │   │   └── permission.service.ts        # getUserPermissions(), can(userId, resource, action, context)
│       │   ├── priority/
│       │   │   └── priority.service.ts          # Ma trận Impact × Urgency → Priority code
│       │   ├── sla/
│       │   │   └── sla-domain.service.ts        # Tính SLA deadline, kiểm tra % đã dùng, is_breached
│       │   └── workflow/
│       │       ├── workflow.service.ts          # assertCanTransition() — validate từ workflow_configs DB
│       │       └── condition.registry.ts        # Map tên function → function kiểm tra điều kiện động
│       │
│       ├── infra/                    # Adapter kết nối với hạ tầng bên ngoài
│       │   ├── prisma/
│       │   │   └── prisma.service.ts            # PrismaClient wrapper, onModuleInit connect
│       │   ├── redis/
│       │   │   └── cache.service.ts             # get/set/del với Redis, fallback in-memory Map
│       │   ├── queue/
│       │   │   └── queue.module.ts              # BullMQ setup, SLA scheduler job
│       │   ├── mail/
│       │   │   └── mail.service.ts              # NodeMailer, render template với {{placeholder}}
│       │   └── websocket/
│       │       └── events.gateway.ts            # Socket.io gateway — push notification realtime
│       │
│       └── modules/                  # Feature modules — mỗi module = 1 bounded context
│           ├── auth/                 # Đăng nhập, refresh token, lấy thông tin cá nhân
│           ├── incident/             # CRUD sự cố, transition, resolve, comment, SLA
│           ├── change/               # CRUD CR, submit, vote, schedule, implement, rollback
│           ├── knowledge/            # CRUD bài viết KB, transition DRAFT→REVIEW→PUBLISHED
│           ├── dashboard/            # Thống kê tổng hợp: incident stats, SLA compliance
│           ├── notification/         # Lắng nghe events, gửi in-app + email
│           ├── audit-log/            # Ghi và truy vấn lịch sử thao tác
│           ├── sla/                  # SLA scheduler: job kiểm tra vi phạm mỗi 5 phút
│           ├── user/                 # Profile, đổi mật khẩu
│           ├── org/                  # Đơn vị tổ chức (orgUnit tree)
│           ├── assignment-group/     # Nhóm xử lý ticket (L1, L2 Core Banking, L2 Network...)
│           ├── rbac/                 # Xem roles và permissions (readonly, admin sửa qua admin/)
│           ├── admin/                # CRUD SLA rules, Workflow configs, Roles, Users, Notifications
│           └── monitor/              # Health check: DB, Redis, Queue status
│
└── frontend/                         # Next.js 15 App Router
    └── src/
        ├── app/                      # File-based routing (Next.js App Router)
        │   ├── (auth)/
        │   │   └── login/            # Trang đăng nhập — không cần auth
        │   └── (dashboard)/          # Route group — share DashboardLayout
        │       ├── layout.tsx        # Layout chung: sidebar, auth check, auto-refresh permissions
        │       ├── page.tsx          # Dashboard — stats cards, incident chart, SLA overview
        │       ├── incidents/
        │       │   ├── page.tsx      # Danh sách sự cố: filter, search, stats
        │       │   ├── new/          # Form tạo sự cố mới (multi-step)
        │       │   └── [id]/         # Chi tiết sự cố: timeline, action buttons, comments
        │       ├── changes/
        │       │   ├── page.tsx      # Danh sách CR: filter theo trạng thái, loại
        │       │   ├── new/          # Form tạo CR (impact assessment, risk level)
        │       │   └── [id]/         # Chi tiết CR: CAB votes, timeline, action buttons
        │       ├── knowledge/
        │       │   ├── page.tsx      # Danh sách bài viết: filter, category chips
        │       │   ├── new/          # Markdown editor, lưu nháp / gửi duyệt
        │       │   └── [id]/
        │       │       ├── page.tsx  # Chi tiết bài: render Markdown, action buttons
        │       │       └── edit/     # Chỉnh sửa bài viết
        │       └── admin/
        │           ├── users/        # CRUD users, gán role
        │           ├── roles/        # CRUD roles, gán permissions
        │           ├── sla/          # Xem/sửa SLA rules theo priority
        │           ├── workflow/     # Xem workflow transitions
        │           ├── assignment-groups/ # CRUD nhóm xử lý, quản lý thành viên
        │           ├── audit-log/    # Xem và export lịch sử thao tác
        │           ├── notifications/ # Template email, notification rules
        │           └── monitor/      # Health check system
        │
        ├── components/               # Reusable UI components
        │   ├── ui/                   # shadcn/ui components (Button, Input, Badge, Dialog...)
        │   ├── layout/
        │   │   └── Sidebar.tsx       # Sidebar navigation với permission-based menu items
        │   ├── incidents/            # IncidentCard, IncidentStatusBadge, SlaProgressBar
        │   ├── changes/              # ChangeCard, ApprovalVotePanel, ChangeTimeline
        │   ├── charts/               # Dashboard charts (Recharts wrappers)
        │   └── shared/               # AuditLogTimeline, PermissionGate, LoadingSpinner
        │
        ├── hooks/
        │   ├── useIncidents.ts       # React Query hooks: useIncidents(), useIncident(id)
        │   ├── useChanges.ts         # React Query hooks: useChanges(), useChange(id)
        │   ├── usePermission.ts      # usePermission(resource, action) → boolean từ Zustand store
        │   └── use-mobile.ts         # Detect mobile viewport
        │
        ├── lib/
        │   ├── api/
        │   │   ├── axios.ts          # Axios instance: base URL, JWT interceptor, auto-refresh 401
        │   │   ├── auth.ts           # authApi: login(), me(), refresh()
        │   │   ├── incidents.ts      # incidentApi: getAll(), getById(), create(), transition()...
        │   │   ├── changes.ts        # changeApi: getAll(), submit(), vote(), schedule()...
        │   │   ├── knowledge.ts      # knowledgeApi: getArticles(), createArticle(), transition()...
        │   │   ├── dashboard.ts      # dashboardApi: getSummary()
        │   │   └── audit-log.ts      # auditLogApi: getLogs(), export()
        │   └── utils.ts              # cn() className merger, formatDate, getErrorMessage()
        │
        ├── stores/
        │   ├── authStore.ts          # Zustand: user, permissions Set, isAuthenticated
        │   │                         # persist → localStorage, refreshPermissions() action
        │   └── incidentUiStore.ts    # Zustand: filter state, selected rows (UI-only)
        │
        └── types/
            ├── auth.ts               # AuthUser, LoginResponse interfaces
            ├── incident.ts           # Incident, IncidentSummary, CreateIncidentDto types
            ├── change.ts             # Change, ChangeRequest, VoteDto types
            └── common.ts             # PaginatedResponse<T>, ApiResponse<T> generic types
```

### Luồng dữ liệu điển hình (Request lifecycle)

```
Browser
  │
  │  1. POST /api/incidents (Bearer token)
  ▼
JwtAuthGuard                     ← Verify JWT, inject user vào request
  │
PermissionGuard                  ← Kiểm tra @RequirePermission('incident','create')
  │                                  gọi PermissionService.can() → check DB/cache
  ▼
IncidentController.create()      ← Validate DTO (class-validator)
  │
IncidentService.create()
  │  ├── PriorityService.calculate(impact, urgency)   → P1/P2/P3/P4
  │  ├── SlaService.computeDueAt(priorityCode)        → deadline timestamp
  │  ├── prisma.incident.create() trong transaction
  │  └── eventEmitter.emit('incident.created', event) → async side effects
  │
ResponseInterceptor              ← Wrap { success: true, data: {...}, timestamp }
  │
  ▼
Browser nhận response

--- Async (sau khi HTTP response đã trả về) ---

EventEmitter
  ├── NotificationService.handleIncidentCreated()
  │     └── MailService.send() + EventsGateway.pushToUser()
  └── AuditLogService.handleIncidentCreated()
        └── prisma.auditLog.create()
```

### Cơ chế RBAC

```
Login → JWT chứa userId (không chứa permissions)
         │
         ▼
PermissionService.getUserPermissions(userId)
  │  1. Kiểm tra Redis cache key "permissions:{userId}"
  │  2. Cache miss → query DB:
  │       UserRole → Role → RolePermission → Permission
  │       Build Set<"resource:action:scope">
  │  3. Cache TTL 5 phút
  │  4. Cache invalidate khi role user thay đổi
         │
         ▼
PermissionService.can(userId, resource, action, context?)
  │  - "all"   scope: full access
  │  - "group" scope: kiểm tra context.groupId ∈ user.groupIds
  │  - "own"   scope: kiểm tra context.ownerId === userId
         │
         ▼
Frontend: usePermission(resource, action) → boolean
  │  Đọc từ Zustand authStore.permissions (Set<string>)
  │  Auto-refresh khi dashboard load qua GET /auth/me
         │
         ▼
Hiển thị / ẩn nút action dựa trên quyền thực tế
```

---

## Tài khoản demo

| Email | Mật khẩu | Role | Tham gia luồng |
|---|---|---|---|
| `admin@bank.com` | `Admin@123456` | Administrator | Toàn quyền tất cả luồng |
| `inc.manager@bank.com` | `Manager@123456` | Incident Manager | IM — giám sát, leo thang, báo cáo |
| `chg.manager@bank.com` | `Manager@123456` | Change Manager | CM — điều phối, duyệt EMERGENCY |
| `cab1@bank.com` | `Cab@123456` | CAB Member | CM — bỏ phiếu phê duyệt |
| `cab2@bank.com` | `Cab@123456` | CAB Member | CM — bỏ phiếu phê duyệt |
| `cab3@bank.com` | `Cab@123456` | CAB Member | CM — bỏ phiếu phê duyệt |
| `l1.agent1@bank.com` | `Agent@123456` | L1 Agent | IM — tiếp nhận, xử lý, phân công |
| `l1.agent2@bank.com` | `Agent@123456` | L1 Agent | IM — tiếp nhận, xử lý, phân công |
| `l2.core@bank.com` | `Agent@123456` | L2 Agent | IM + CM — xử lý chuyên sâu, viết KB |
| `l2.network@bank.com` | `Agent@123456` | L2 Agent | IM + CM — xử lý chuyên sâu, viết KB |
| `km.reviewer@bank.com` | `Review@123456` | Knowledge Reviewer | KM — duyệt và xuất bản bài viết |
| `viewer@bank.com` | `Viewer@123456` | Viewer | Chỉ xem báo cáo + dashboard |
| `user.hcm@bank.com` | `User@123456` | End User | IM — mở ticket; CM — yêu cầu thay đổi |
| `user.danang@bank.com` | `User@123456` | End User | IM — mở ticket |

---

## Luồng 1 — Incident Management

### Tổng quan

Xử lý sự cố IT từ lúc phát sinh đến khi đóng, kèm theo SLA tự động và leo thang.

### Trạng thái & chuyển tiếp

```
                    ┌─────────────┐
                    │     NEW     │  ← Ticket vừa được tạo
                    └──────┬──────┘
              assign:all   │   escalate:all
           ┌───────────────┼───────────────────┐
           ▼               │                   ▼
  ┌─────────────────┐      │          ┌──────────────┐
  │   IN_PROGRESS   │──────┤          │  ESCALATED   │
  └────────┬────────┘      │          └──────┬───────┘
           │ update:all    │  escalate        │
           │               │                 │ assign:all
  ┌────────▼────────┐      │          ┌──────▼───────┐
  │     PENDING     │──────┘          │  IN_PROGRESS │
  └────────┬────────┘                 └──────────────┘
   close:all│  escalate:all
           ▼
  ┌─────────────────┐      resolve:all
  │    RESOLVED     │ ◄──────────────────────────────
  └────────┬────────┘
   close:all│  update:all (mở lại)
           ▼
  ┌─────────────────┐
  │     CLOSED      │
  └─────────────────┘
```

### Các bước vận hành chi tiết

#### Bước 1 — End User mở ticket

**Tài khoản:** `user.hcm@bank.com`, `user.danang@bank.com`, `user.hoiso@bank.com`

1. Đăng nhập → vào **Sự cố** → nhấn **Tạo sự cố mới**
2. Điền: tiêu đề, mô tả, impact, urgency → hệ thống tự tính priority (ma trận Impact × Urgency)
3. Ticket được tạo với trạng thái **NEW**, tự động gán nhóm **Service Desk (L1)**
4. SLA bắt đầu tính từ thời điểm tạo

> **Quyền cần có:** `incident:create:all`

---

#### Bước 2 — L1 Agent tiếp nhận

**Tài khoản:** `l1.agent1@bank.com`, `l1.agent2@bank.com`

**Trường hợp A — Tự xử lý:**
1. Vào **Sự cố** → thấy tất cả ticket mới
2. Mở ticket → nhấn **Tiếp nhận & Xử lý** → ticket chuyển **IN_PROGRESS**
3. Hệ thống ghi nhận `assignedTo` = L1 agent đang đăng nhập

**Trường hợp B — Chuyển nhóm L2:**
1. Nhận ticket → xác định cần chuyên gia
2. Nhấn **Phân công lại** → chọn nhóm L2 phù hợp (Core Banking / Network...)
3. Ticket vẫn **IN_PROGRESS**, `assignedGroup` thay đổi sang nhóm L2

**Trường hợp C — Leo thang ngay:**
1. Ticket ưu tiên P1/P2 khẩn cấp → nhấn **Leo thang**
2. Ticket chuyển **ESCALATED**, thông báo gửi đến Incident Manager

> **Quyền cần có:** `incident:read:all`, `incident:assign:all`, `incident:escalate:all`

---

#### Bước 3 — L2 Agent xử lý chuyên sâu

**Tài khoản:** `l2.core@bank.com`, `l2.network@bank.com`

1. Nhận thông báo ticket được phân công vào nhóm mình
2. Mở ticket → tra cứu **Cơ sở tri thức** (KB) để tìm giải pháp
3. Cập nhật ghi chú tiến độ qua **Bình luận**
4. Khi xử lý xong → nhấn **Giải quyết** → điền ghi chú giải pháp → **RESOLVED**

> **Quyền cần có:** `incident:read:all`, `incident:resolve:all`, `incident:comment:all`

---

#### Bước 4 — Xác nhận & Đóng ticket

**Tài khoản:** End User, L1 Agent, L2 Agent, Incident Manager

- **End User** nhận thông báo ticket đã giải quyết → xem giải pháp
- Nếu hài lòng: **End User** tự đóng (`close:own`) hoặc **Agent** đóng (`close:all`) → **CLOSED**
- Nếu chưa ổn: **Agent** nhấn **Mở lại** → quay về **IN_PROGRESS**
- Sau 24 giờ không phản hồi: hệ thống **tự động đóng** (cấu hình `AUTO_CLOSE_AFTER_HOURS`)

---

#### Bước 5 — SLA & Leo thang tự động

Hệ thống chạy job mỗi **5 phút** kiểm tra:

| Ngưỡng | Hành động |
|---|---|
| ≥ 75% thời gian SLA đã dùng | Gửi cảnh báo cho Incident Manager |
| Vi phạm SLA | Tự động chuyển **ESCALATED**, thông báo khẩn |

**SLA theo priority:**

| Priority | Response | Resolution | Leo thang sau |
|---|---|---|---|
| P1 — Critical | 15 phút | 4 giờ | 1 giờ |
| P2 — High | 30 phút | 8 giờ | 2 giờ |
| P3 — Medium | 2 giờ | 24 giờ | 8 giờ |
| P4 — Low | 8 giờ | 72 giờ | 24 giờ |

---

#### Vai trò tổng hợp — IM

| Tài khoản | Tạo | Xem | Phân công | Leo thang | Giải quyết | Đóng |
|---|---|---|---|---|---|---|
| End User | ✅ | Chỉ của mình | ❌ | ❌ | ❌ | Chỉ của mình |
| L1 Agent | ✅ | Tất cả | ✅ | ✅ | Nhóm mình | ✅ |
| L2 Agent | ✅ | Tất cả | ✅ | ✅ | ✅ | ✅ |
| Incident Manager | ✅ | Tất cả | ✅ | ✅ | ✅ | ✅ |
| CAB Member | ❌ | Tất cả (đọc) | ❌ | ❌ | ❌ | ❌ |
| Admin | ✅ | Tất cả | ✅ | ✅ | ✅ | ✅ |

---

## Luồng 2 — Change Management

### Tổng quan

Kiểm soát mọi thay đổi lên hệ thống production, từ đề xuất → CAB bỏ phiếu → lên lịch → triển khai.

### Phân loại CR

| Loại | Mô tả | Phê duyệt | SLA |
|---|---|---|---|
| **STANDARD** | Thay đổi định kỳ đã tiền phê duyệt (patch routine, backup...) | Tự động | Ngay lập tức |
| **NORMAL** | Thay đổi thông thường cần đánh giá rủi ro | CAB ≥ 3 phiếu đồng ý | 5 ngày làm việc |
| **EMERGENCY** | Khẩn cấp, phục vụ giải quyết incident P1/P2 | Change Manager hoặc 1 CAB | 2 giờ |

### Trạng thái & chuyển tiếp

```
  ┌─────────┐
  │  DRAFT  │  ← CR vừa được tạo
  └────┬────┘
  submit:own│  update:own (hủy)
       ▼         ▼
  ┌──────────┐  ┌───────────┐
  │SUBMITTED │  │ CANCELLED │
  └────┬─────┘  └───────────┘
       │
  ┌────┴──────────────────────────┐
  │ approve:all  │  reject:all    │  ← CAB bỏ phiếu
  ▼              ▼                │
┌──────────┐  ┌──────────┐        │ schedule:all (STANDARD)
│ APPROVED │  │ REJECTED │        ▼
└────┬─────┘  └──────────┘  ┌──────────┐
schedule:all                │SCHEDULED │
     └──────────────────────┤          │
                             └────┬─────┘
                         implement:all│
                                  ▼
                          ┌─────────────────┐
                          │  IMPLEMENTING   │
                          └────────┬────────┘
                        complete:all│  rollback:all
                               ▼         ▼
                           ┌──────┐  ┌───────────┐
                           │ DONE │  │ CANCELLED │
                           └──────┘  └───────────┘
```

### Các bước vận hành chi tiết

#### Bước 1 — Tạo Change Request

**Tài khoản:** `l2.core@bank.com`, `l2.network@bank.com`, `chg.manager@bank.com`, `user.hcm@bank.com`

1. Vào **Thay đổi** → nhấn **Tạo CR mới**
2. Điền: tiêu đề, mô tả thay đổi, lý do, loại (STANDARD/NORMAL/EMERGENCY), mức rủi ro
3. CR được tạo trạng thái **DRAFT**
4. Chỉnh sửa thêm, đính kèm tài liệu → sẵn sàng

> **Quyền cần có:** `change:create:all`

---

#### Bước 2 — Submit để xét duyệt

**Tài khoản:** Người tạo CR (`submit:own`) hoặc Change Manager (`submit:all`)

1. Mở CR đang **DRAFT** → nhấn **Gửi phê duyệt**
2. CR chuyển sang **SUBMITTED**
3. Hệ thống tự động:
   - **STANDARD**: chuyển thẳng **APPROVED** (auto-approve), bỏ qua bước CAB
   - **NORMAL/EMERGENCY**: gửi thông báo đến tất cả CAB Members

---

#### Bước 3 — CAB bỏ phiếu (chỉ NORMAL/EMERGENCY)

**Tài khoản:** `cab1@bank.com`, `cab2@bank.com`, `cab3@bank.com`

1. Nhận thông báo "CR cần phê duyệt" → vào **Thay đổi**
2. Mở CR đang **SUBMITTED** → đọc nội dung, đánh giá rủi ro
3. Nhấn **Đồng ý** hoặc **Từ chối**, kèm ghi chú lý do

**Kết quả tự động:**

| Loại | Điều kiện APPROVED | Điều kiện REJECTED |
|---|---|---|
| NORMAL | ≥ 3 CAB đồng ý | ≥ 3 CAB từ chối hoặc timeout 72h |
| EMERGENCY | ≥ 1 CAB đồng ý | ≥ 2 CAB từ chối hoặc timeout 4h |

> **Quyền cần có:** `change:read:all`, `change:approve:all`, `change:reject:all`

---

#### Bước 4 — Lên lịch triển khai

**Tài khoản:** `chg.manager@bank.com`

1. Mở CR đang **APPROVED** → nhấn **Lên lịch**
2. Chọn ngày giờ triển khai (maintenance window)
3. CR chuyển **SCHEDULED**, thông báo gửi đến nhóm triển khai và các bên liên quan

> **Quyền cần có:** `change:schedule:all`

---

#### Bước 5 — Triển khai

**Tài khoản:** `l2.core@bank.com`, `l2.network@bank.com`, `chg.manager@bank.com`

1. Đến giờ triển khai → mở CR **SCHEDULED** → nhấn **Bắt đầu triển khai**
2. CR chuyển **IMPLEMENTING**
3. Thực hiện thay đổi thực tế trên hệ thống
4. Khi hoàn thành → nhấn **Hoàn thành** → **DONE**
5. Nếu có sự cố khi triển khai → nhấn **Rollback & Hủy** → **CANCELLED**

> **Quyền cần có:** `change:implement:all`, `change:complete:all`, `change:rollback:all`

---

#### Vai trò tổng hợp — CM

| Tài khoản | Tạo CR | Xem | Submit | Bỏ phiếu | Lên lịch | Triển khai | Hoàn thành |
|---|---|---|---|---|---|---|---|
| End User | ✅ | Của mình | Của mình | ❌ | ❌ | ❌ | ❌ |
| L1 Agent | ❌ | Tất cả (đọc) | ❌ | ❌ | ❌ | ❌ | ❌ |
| L2 Agent | ✅ | Tất cả | Của mình | ❌ | ❌ | ✅ | ❌ |
| Change Manager | ✅ | Tất cả | ✅ | ✅ | ✅ | ✅ | ✅ |
| CAB Member | ❌ | Tất cả | ❌ | ✅ | ❌ | ❌ | ❌ |
| Incident Manager | ❌ | Tất cả (đọc) | ❌ | ❌ | ❌ | ❌ | ❌ |
| Admin | ✅ | Tất cả | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## Luồng 3 — Knowledge Management

### Tổng quan

Tạo, duyệt và khai thác bài viết tri thức (KB) để giải quyết incident nhanh hơn, giảm phụ thuộc vào cá nhân.

### Vòng đời bài viết

```
  ┌───────┐  write:all   ┌────────┐  review:all  ┌───────────┐
  │ DRAFT │ ──────────► │ REVIEW │ ────────────► │ PUBLISHED │
  └───────┘              └────────┘              └─────┬─────┘
      ▲                       │                        │
      │              reject   │                  review:all
      └───────────────────────┘                        │
                                                        ▼
                                                ┌──────────────┐
                                                │   ARCHIVED   │
                                                └──────────────┘
```

### Phân loại bài viết

| Loại | Mô tả | Ví dụ |
|---|---|---|
| **HOW_TO** | Hướng dẫn sử dụng | Cách đặt lại mật khẩu |
| **TROUBLESHOOT** | Xử lý sự cố | Lỗi VPN không kết nối được |
| **POLICY** | Quy trình & chính sách | Quy trình phê duyệt CR |
| **KNOWN_ERROR** | Lỗi đã biết + workaround | Lỗi Core Banking sau upgrade |
| **FAQ** | Câu hỏi thường gặp | Câu hỏi về bảo mật |

### Các bước vận hành chi tiết

#### Bước 1 — Soạn bài viết

**Tài khoản có quyền soạn (`knowledge:write`):**
`l2.core@bank.com`, `l2.network@bank.com`, `inc.manager@bank.com`, `chg.manager@bank.com`, `km.reviewer@bank.com`, `admin@bank.com`

1. Vào **Tri thức (KB)** → nhấn **Viết bài mới**
2. Nhập tiêu đề *(bắt buộc)*, tóm tắt, nội dung *(hỗ trợ Markdown)*
3. Chọn loại bài (HOW_TO / TROUBLESHOOT / POLICY / KNOWN_ERROR / FAQ)
4. Chọn danh mục, thêm tags
5. Chọn hành động:
   - **Lưu nháp** → trạng thái **DRAFT** (lưu để chỉnh sửa tiếp)
   - **Gửi duyệt** → trạng thái **REVIEW** (gửi cho reviewer)
   - **Xuất bản ngay** *(chỉ reviewer/admin)* → thẳng **PUBLISHED**

---

#### Bước 2 — Xét duyệt

**Tài khoản có quyền duyệt (`knowledge:review`):**
`km.reviewer@bank.com`, `inc.manager@bank.com`, `chg.manager@bank.com`, `admin@bank.com`

1. Vào **Tri thức (KB)** → lọc **Chờ duyệt**
2. Mở bài đang **REVIEW** → đọc nội dung, kiểm tra độ chính xác
3. Chọn:
   - **Xuất bản** → **PUBLISHED** (có thể tìm kiếm bởi tất cả)
   - **Trả về** → quay lại **DRAFT** (kèm ghi chú để tác giả chỉnh sửa)

---

#### Bước 3 — Sử dụng trong quá trình xử lý incident

**Tất cả tài khoản có `knowledge:read`** (tất cả role trừ user không có tài khoản)

1. Khi xử lý incident → mở tab **Tra cứu KB**
2. Tìm kiếm theo từ khoá, lọc theo loại/danh mục
3. Đọc bài viết → áp dụng giải pháp
4. Đánh giá bài viết: 👍 Hữu ích / 👎 Không hữu ích
5. Hệ thống ghi nhận `viewCount`, `helpfulCount` để xếp hạng bài viết chất lượng

---

#### Bước 4 — Lưu trữ bài viết lỗi thời

**Tài khoản có quyền duyệt (`knowledge:review`)**

1. Mở bài **PUBLISHED** đã lỗi thời
2. Nhấn **Lưu trữ** → **ARCHIVED**
3. Bài lưu trữ không hiển thị trong tìm kiếm thông thường
4. Nếu cần khôi phục: nhấn **Phục hồi** → quay lại **DRAFT**

---

#### Vai trò tổng hợp — KM

| Tài khoản | Xem PUBLISHED | Soạn bài | Gửi duyệt | Duyệt/Xuất bản | Quản lý danh mục |
|---|---|---|---|---|---|
| End User | ✅ | ❌ | ❌ | ❌ | ❌ |
| L1 Agent | ✅ | ❌ | ❌ | ❌ | ❌ |
| L2 Agent | ✅ + DRAFT của mình | ✅ | ✅ | ❌ | ❌ |
| Incident Manager | ✅ + DRAFT | ✅ | ✅ | ✅ | ❌ |
| Change Manager | ✅ + DRAFT | ✅ | ✅ | ✅ | ❌ |
| Knowledge Reviewer | ✅ + tất cả | ✅ | ✅ | ✅ | ✅ |
| Admin | ✅ + tất cả | ✅ | ✅ | ✅ | ✅ |
| CAB Member | ✅ | ❌ | ❌ | ❌ | ❌ |
| Viewer | ✅ | ❌ | ❌ | ❌ | ❌ |

---

## Cài đặt & khởi động

### 1. Yêu cầu

- Node.js >= 18.x
- PostgreSQL 15+
- Redis 7+ *(tùy chọn — có in-memory fallback cho dev)*

### 2. Backend

```bash
cd backend

# Cài dependencies
npm install

# Cấu hình môi trường
cp .env.example .env
# Sửa DATABASE_URL, JWT_SECRET...

# Tạo database schema
npx prisma migrate dev --name init

# Seed dữ liệu khởi tạo (permissions, roles, users, workflow...)
npm run seed

# Khởi động dev server
npm run start:dev
# API: http://localhost:4000/api
# Swagger: http://localhost:4000/api/docs
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
# http://localhost:3000
```

---

## API Endpoints chính

### Incident

| Method | Path | Mô tả | Quyền |
|---|---|---|---|
| `GET` | `/api/incidents` | Danh sách sự cố | `incident:read:*` |
| `POST` | `/api/incidents` | Tạo sự cố mới | `incident:create:all` |
| `GET` | `/api/incidents/:id` | Chi tiết sự cố | `incident:read:*` |
| `PATCH` | `/api/incidents/:id/assign` | Phân công nhóm/người | `incident:assign:*` |
| `POST` | `/api/incidents/:id/transition` | Chuyển trạng thái | Theo workflow config |
| `POST` | `/api/incidents/:id/resolve` | Giải quyết sự cố | `incident:resolve:*` |
| `POST` | `/api/incidents/:id/comments` | Thêm bình luận | `incident:comment:all` |

### Change

| Method | Path | Mô tả | Quyền |
|---|---|---|---|
| `GET` | `/api/changes` | Danh sách CR | `change:read:*` |
| `POST` | `/api/changes` | Tạo CR mới | `change:create:all` |
| `POST` | `/api/changes/:id/submit` | Gửi phê duyệt | `change:submit:*` |
| `POST` | `/api/changes/:id/vote` | CAB bỏ phiếu | `change:approve:all` |
| `POST` | `/api/changes/:id/schedule` | Lên lịch triển khai | `change:schedule:all` |
| `POST` | `/api/changes/:id/implement` | Bắt đầu triển khai | `change:implement:all` |
| `POST` | `/api/changes/:id/complete` | Hoàn thành | `change:complete:all` |

### Knowledge

| Method | Path | Mô tả | Quyền |
|---|---|---|---|
| `GET` | `/api/knowledge` | Danh sách bài viết | `knowledge:read:all` |
| `POST` | `/api/knowledge` | Tạo bài viết | `knowledge:write:all` |
| `GET` | `/api/knowledge/:id` | Chi tiết bài viết | `knowledge:read:all` |
| `PATCH` | `/api/knowledge/:id` | Chỉnh sửa bài viết | `knowledge:write:all` |
| `POST` | `/api/knowledge/:id/transition` | Chuyển trạng thái | `knowledge:write:all` / `knowledge:review:all` |
| `POST` | `/api/knowledge/:id/feedback` | Đánh giá bài viết | `knowledge:read:all` |

Full API docs: `http://localhost:4000/api/docs`

---

## Biến môi trường (Backend)

| Biến | Mô tả | Mặc định |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://...` |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `JWT_SECRET` | Secret key cho access token | *(bắt buộc thay đổi)* |
| `JWT_EXPIRES_IN` | Thời hạn access token | `15m` |
| `JWT_REFRESH_SECRET` | Secret cho refresh token | *(bắt buộc thay đổi)* |
| `JWT_REFRESH_EXPIRES_IN` | Thời hạn refresh token | `7d` |
| `SMTP_HOST` | SMTP server | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP port | `587` |
| `SMTP_USER` | Email gửi đi | |
| `SMTP_PASS` | App password | |
| `FRONTEND_URL` | URL frontend (CORS) | `http://localhost:3000` |
| `PORT` | Port backend | `4000` |
