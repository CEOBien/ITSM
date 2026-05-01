# Mini ITSM System v2.0

He thong quan ly su co (Incident Management) va thay doi (Change Management) IT cho ngan hang.

## Kien Truc Tong Quan

```
┌────────────────────────────────────────────┐
│  Frontend — Next.js 14 App Router          │
│  TailwindCSS + shadcn/ui + React Query     │
│  Port: 3000                                │
└──────────────────────┬─────────────────────┘
                       │ HTTP/WebSocket
┌──────────────────────▼─────────────────────┐
│  Backend — NestJS v11 + TypeScript         │
│  REST API + Swagger + WebSocket            │
│  Port: 4000                                │
├────────────────────────────────────────────┤
│  Domain Services                           │
│  WorkflowService + SlaService              │
│  ApprovalService + PermissionService       │
├────────────────────────────────────────────┤
│  Infrastructure                            │
│  PostgreSQL 15 + Redis 7 + BullMQ          │
└────────────────────────────────────────────┘
```

## Yeu Cau He Thong

- Node.js >= 18.x
- npm >= 9.x
- PostgreSQL 15+ (local hoac Docker)
- Redis 7+ (local hoac Docker)

## Cau Truc Thu Muc

```
ITSM/
├── backend/              # NestJS API
│   ├── src/
│   │   ├── infra/        # PrismaService, CacheService, Queue, WebSocket, Mail
│   │   ├── domain/       # WorkflowService, SlaService, PermissionService...
│   │   ├── common/       # Guards, Decorators, Filters, Interceptors, DTOs
│   │   └── modules/      # auth, user, org, incident, change, sla, notification...
│   ├── prisma/
│   │   ├── schema.prisma # Database schema
│   │   └── seed.ts       # Seed data khoi tao
│   └── .env              # Environment variables
├── frontend/             # Next.js App Router
│   └── src/
│       ├── app/          # Pages
│       ├── components/   # UI Components
│       ├── hooks/        # React Query hooks
│       ├── stores/       # Zustand stores
│       ├── lib/          # axios, API functions
│       └── types/        # TypeScript types
└── docker-compose.yml    # PostgreSQL + Redis (cho dev)
```

## Cai Dat Nhanh

### 1. Khoi dong PostgreSQL + Redis

Neu chua co PostgreSQL/Redis local, dung Docker:

```bash
docker-compose up -d
```

Hoac dung PostgreSQL/Redis da co san, cap nhat `DATABASE_URL` va `REDIS_URL` trong `backend/.env`.

### 2. Setup Backend

```bash
cd backend

# 1. Cai dat dependencies (neu chua co)
npm install

# 2. Kiem tra file .env
cp .env.example .env
# Chinh sua DATABASE_URL, REDIS_URL, JWT_SECRET...

# 3. Tao database va apply schema
npx prisma migrate dev --name init

# 4. Seed du lieu khoi tao
npm run seed
# > Tao permissions, roles, lookup values, SLA rules, workflow configs, users...

# 5. Khoi dong development server
npm run start:dev
# API chay tai: http://localhost:4000/api
# Swagger: http://localhost:4000/api/docs
```

### 3. Setup Frontend

```bash
cd frontend

# 1. Cai dat dependencies (neu chua co)
npm install

# 2. Kiem tra .env.local
# NEXT_PUBLIC_API_URL=http://localhost:4000/api

# 3. Khoi dong
npm run dev
# Frontend chay tai: http://localhost:3000
```

## Tai Khoan Demo

| Email | Mat khau | Role |
|-------|----------|------|
| admin@bank.com | Admin@123456 | Administrator |
| inc.manager@bank.com | Manager@123456 | Incident Manager |
| chg.manager@bank.com | Manager@123456 | Change Manager |
| cab1@bank.com | Cab@123456 | CAB Member |
| l1.agent1@bank.com | Agent@123456 | L1 Agent |
| l2.core@bank.com | Agent@123456 | L2 Agent |
| viewer@bank.com | Viewer@123456 | Viewer |

## API Endpoints Chinh

| Method | Path | Mo ta |
|--------|------|-------|
| POST | /api/auth/login | Dang nhap |
| GET | /api/auth/me | Lay thong tin ca nhan |
| GET | /api/incidents | Danh sach incident |
| POST | /api/incidents | Tao incident moi |
| PATCH | /api/incidents/:id/assign | Phan cong incident |
| POST | /api/incidents/:id/transition | Chuyen trang thai |
| POST | /api/incidents/:id/resolve | Giai quyet incident |
| GET | /api/changes | Danh sach change request |
| POST | /api/changes | Tao change request |
| POST | /api/changes/:id/submit | Submit de CAB review |
| POST | /api/changes/:id/vote | CAB vote (approve/reject) |
| POST | /api/changes/:id/schedule | Len lich trien khai |
| POST | /api/changes/:id/implement | Bat dau trien khai |
| GET | /api/dashboard/summary | Tong hop dashboard |
| GET | /api/admin/sla-rules | SLA rules (Admin) |
| GET | /api/admin/workflow-configs | Workflow config (Admin) |

Full API docs: `http://localhost:4000/api/docs`

## Nguyen Tac Thiet Ke

1. **Config-driven**: Moi gia tri nghiep vu (status, priority, SLA threshold, workflow...) luu trong DB — thay doi ma khong can deploy lai.

2. **Event-driven**: Cac side effect (notification, audit log, escalation) thuc hien qua EventEmitter — modules khong goi truc tiep vao nhau.

3. **RBAC dong**: Quyen han doc tu DB, cache Redis 5 phut. Admin co the sua quyen ma khong can restart.

4. **SLA tu dong**: BullMQ job kiem tra SLA vi pham va tu dong leo thang moi 5 phut.

## Bien Moi Truong (Backend)

| Bien | Mo ta | Mac dinh |
|------|-------|---------|
| DATABASE_URL | Postgres connection string | postgresql://... |
| REDIS_URL | Redis connection string | redis://localhost:6379 |
| JWT_SECRET | Secret key cho access token | (bat buoc thay doi) |
| JWT_EXPIRES_IN | Thoi han access token | 15m |
| JWT_REFRESH_SECRET | Secret cho refresh token | (bat buoc thay doi) |
| JWT_REFRESH_EXPIRES_IN | Thoi han refresh token | 7d |
| SMTP_HOST | SMTP server | smtp.gmail.com |
| SMTP_PORT | SMTP port | 587 |
| SMTP_USER | Email gui di | |
| SMTP_PASS | App password | |
| FRONTEND_URL | URL frontend (CORS) | http://localhost:3000 |
| PORT | Port backend | 4000 |

## Phat Trien Tiep Theo

- [ ] Phan dinh ky leo thang tu dong (CRON hoac BullMQ repeat)
- [ ] Upload file dinh kem incident
- [ ] Dashboard bao cao SLA nang cao (bieu do)
- [ ] Import/Export Excel danh sach incident
- [ ] Change Calendar view (xem theo lich)
- [ ] Integration hook: Slack, Teams notification
- [ ] Two-factor authentication
- [ ] Audit log export
