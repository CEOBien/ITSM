'use client';

export const dynamic = 'force-dynamic';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/axios';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api/axios';
import {
  Users, UserPlus, Trash2, Crown, User, Mail,
  Plus, ChevronDown, ChevronRight, Shield,
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface GroupMember {
  userId: string;
  role: string;
  user: { id: string; fullName: string; email: string };
}

interface AssignmentGroup {
  id: string;
  code: string;
  name: string;
  description?: string;
  email?: string;
  isActive: boolean;
  members: GroupMember[];
  _count: { assignedIncidents: number };
}

interface SystemUser { id: string; fullName: string; email: string; }

/** Khop PaginationDto.pageSize toi da tren backend (100) */
const USERS_PAGE_SIZE = 100;

type UsersListBody = {
  data?: SystemUser[];
  meta?: { totalPages?: number };
};

// ─── Hooks ───────────────────────────────────────────────────────────────────

function useGroups() {
  return useQuery({
    queryKey: ['assignment-groups'],
    queryFn: () => api.get<{ data: AssignmentGroup[] }>('/assignment-groups?includeInactive=true').then((r) => r.data.data ?? []),
  });
}

/**
 * Lay toan bo user cho dropdown them vao nhom.
 * GET /users mac dinh chi 20 ban ghi/trang — truoc day chi load trang 1 nen thieu user.
 */
function useAllUsers() {
  return useQuery({
    queryKey: ['users-all'],
    queryFn: async () => {
      const first = await api.get<UsersListBody>('/users', {
        params: { page: 1, pageSize: USERS_PAGE_SIZE },
      });
      const body = first.data;
      const rows: SystemUser[] = [...(body.data ?? [])];
      const totalPages = Math.max(1, body.meta?.totalPages ?? 1);
      for (let page = 2; page <= totalPages; page++) {
        const res = await api.get<UsersListBody>('/users', {
          params: { page, pageSize: USERS_PAGE_SIZE },
        });
        rows.push(...(res.data.data ?? []));
      }
      return rows;
    },
  });
}

// ─── Role badge ───────────────────────────────────────────────────────────────

function RoleBadge({ role }: { role: string }) {
  return role === 'LEAD'
    ? <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200"><Crown className="h-2.5 w-2.5" />Trưởng nhóm</span>
    : <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200"><User className="h-2.5 w-2.5" />Thành viên</span>;
}

// ─── Group Card ───────────────────────────────────────────────────────────────

function GroupCard({ group, users }: { group: AssignmentGroup; users: SystemUser[] }) {
  const qc = useQueryClient();
  const [expanded, setExpanded] = useState(true);
  const [addUserId, setAddUserId] = useState('');
  const [addRole, setAddRole] = useState('MEMBER');
  const [showAdd, setShowAdd] = useState(false);

  const memberIds = new Set(group.members.map((m) => m.userId));
  const available = users.filter((u) => !memberIds.has(u.id));

  const addMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) =>
      api.post(`/assignment-groups/${group.id}/members`, { userId, role }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['assignment-groups'] });
      setAddUserId('');
      setShowAdd(false);
      toast.success('Đã thêm thành viên');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const removeMutation = useMutation({
    mutationFn: (userId: string) =>
      api.delete(`/assignment-groups/${group.id}/members/${userId}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['assignment-groups'] });
      toast.success('Đã xoá thành viên');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const roleToggle = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) =>
      api.patch(`/assignment-groups/${group.id}/members/${userId}/role`, { role }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['assignment-groups'] });
      toast.success('Đã cập nhật vai trò');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <div className={`bg-white rounded-2xl border shadow-sm overflow-hidden ${!group.isActive ? 'opacity-60' : ''}`}>
      {/* Header */}
      <div
        className="flex items-center gap-3 p-4 cursor-pointer hover:bg-muted/30 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Shield className="h-4 w-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm">{group.name}</span>
            <code className="text-[10px] bg-muted px-1.5 py-0.5 rounded font-mono text-muted-foreground">{group.code}</code>
            {!group.isActive && <span className="text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded">Đã tắt</span>}
          </div>
          {group.description && <p className="text-xs text-muted-foreground mt-0.5 truncate">{group.description}</p>}
        </div>
        <div className="flex items-center gap-3 shrink-0 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{group.members.length}</span>
          <span className="flex items-center gap-1 text-blue-600"><Shield className="h-3.5 w-3.5" />{group._count.assignedIncidents} ticket</span>
          {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </div>
      </div>

      {expanded && (
        <div className="border-t px-4 pb-4 pt-3 space-y-3">
          {/* Email nhóm */}
          {group.email && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Mail className="h-3.5 w-3.5" />
              <span>{group.email}</span>
            </div>
          )}

          {/* Danh sách thành viên */}
          {group.members.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4 border-2 border-dashed rounded-xl">
              Chưa có thành viên nào
            </p>
          ) : (
            <div className="space-y-2">
              {group.members.map((m) => (
                <div key={m.userId} className="flex items-center gap-2 p-2.5 rounded-xl bg-muted/30 border">
                  <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold shrink-0">
                    {m.user.fullName.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium leading-none">{m.user.fullName}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{m.user.email}</p>
                  </div>
                  <RoleBadge role={m.role} />
                  {/* Toggle LEAD/MEMBER */}
                  <button
                    className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2"
                    onClick={() => roleToggle.mutate({ userId: m.userId, role: m.role === 'LEAD' ? 'MEMBER' : 'LEAD' })}
                    title={m.role === 'LEAD' ? 'Hạ xuống Thành viên' : 'Nâng lên Trưởng nhóm'}
                  >
                    {m.role === 'LEAD' ? 'Hạ' : 'Nâng'}
                  </button>
                  <button
                    className="text-muted-foreground hover:text-red-600 transition-colors"
                    onClick={() => removeMutation.mutate(m.userId)}
                    title="Xoá khỏi nhóm"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Thêm thành viên */}
          {showAdd ? (
            <div className="flex gap-2 items-center">
              <select
                className="flex-1 text-sm border rounded-lg px-2 py-1.5 bg-white"
                value={addUserId}
                onChange={(e) => setAddUserId(e.target.value)}
              >
                <option value="">-- Chọn người dùng --</option>
                {available.map((u) => (
                  <option key={u.id} value={u.id}>{u.fullName} ({u.email})</option>
                ))}
              </select>
              <select
                className="text-sm border rounded-lg px-2 py-1.5 bg-white"
                value={addRole}
                onChange={(e) => setAddRole(e.target.value)}
              >
                <option value="MEMBER">Thành viên</option>
                <option value="LEAD">Trưởng nhóm</option>
              </select>
              <Button size="sm" className="rounded-lg h-8"
                disabled={!addUserId || addMutation.isPending}
                onClick={() => addMutation.mutate({ userId: addUserId, role: addRole })}
              >
                Thêm
              </Button>
              <Button size="sm" variant="ghost" className="rounded-lg h-8" onClick={() => setShowAdd(false)}>
                Huỷ
              </Button>
            </div>
          ) : (
            <Button size="sm" variant="outline" className="w-full rounded-xl border-dashed gap-1.5 text-xs"
              onClick={() => setShowAdd(true)}
            >
              <UserPlus className="h-3.5 w-3.5" /> Thêm thành viên
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Create group modal ───────────────────────────────────────────────────────

function CreateGroupModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ name: '', code: '', description: '', email: '' });

  const createMutation = useMutation({
    mutationFn: () => api.post('/assignment-groups', form),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['assignment-groups'] });
      toast.success('Đã tạo nhóm xử lý');
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <h2 className="text-base font-semibold">Tạo nhóm xử lý mới</h2>
        <div className="space-y-3">
          {[
            { key: 'name', label: 'Tên nhóm *', placeholder: 'VD: Nhóm Hỗ trợ L1' },
            { key: 'code', label: 'Mã nhóm *', placeholder: 'VD: SD_L1 (tự động viết hoa)' },
            { key: 'description', label: 'Mô tả', placeholder: 'Mô tả chức năng nhóm' },
            { key: 'email', label: 'Email nhóm', placeholder: 'group@bank.com' },
          ].map(({ key, label, placeholder }) => (
            <div key={key}>
              <p className="text-xs font-medium text-muted-foreground mb-1">{label}</p>
              <input
                className="w-full text-sm border rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder={placeholder}
                value={form[key as keyof typeof form]}
                onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
              />
            </div>
          ))}
        </div>
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" className="rounded-lg" onClick={onClose}>Huỷ</Button>
          <Button size="sm" className="rounded-lg gap-1.5"
            disabled={!form.name || !form.code || createMutation.isPending}
            onClick={() => createMutation.mutate()}
          >
            <Plus className="h-3.5 w-3.5" /> Tạo nhóm
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function AssignmentGroupsPage() {
  const { data: groups = [], isLoading } = useGroups();
  const { data: users = [] } = useAllUsers();
  const [showCreate, setShowCreate] = useState(false);

  const active   = groups.filter((g) => g.isActive);
  const inactive = groups.filter((g) => !g.isActive);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Nhóm xử lý (Assignment Groups)</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Quản lý nhóm IT và thành viên — chỉ thành viên trong nhóm mới có thể xử lý ticket được phân công
          </p>
        </div>
        <Button className="gap-1.5 rounded-xl" onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4" /> Tạo nhóm mới
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Nhóm đang hoạt động', value: active.length, icon: <Shield className="h-5 w-5" />, cls: 'text-blue-600 bg-blue-50' },
          { label: 'Tổng thành viên', value: active.reduce((s, g) => s + g.members.length, 0), icon: <Users className="h-5 w-5" />, cls: 'text-emerald-600 bg-emerald-50' },
          { label: 'Ticket đang xử lý', value: active.reduce((s, g) => s + g._count.assignedIncidents, 0), icon: <Shield className="h-5 w-5" />, cls: 'text-purple-600 bg-purple-50' },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border shadow-sm p-4 flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.cls}`}>{s.icon}</div>
            <div>
              <p className="text-2xl font-bold">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Groups */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}
        </div>
      ) : (
        <div className="space-y-3">
          {active.map((g) => <GroupCard key={g.id} group={g} users={users} />)}
          {inactive.length > 0 && (
            <>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider pt-2">Đã tắt</p>
              {inactive.map((g) => <GroupCard key={g.id} group={g} users={users} />)}
            </>
          )}
        </div>
      )}

      {showCreate && <CreateGroupModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}
