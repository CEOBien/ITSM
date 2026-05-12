'use client';

export const dynamic = 'force-dynamic';

import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/axios';
import { getErrorMessage } from '@/lib/api/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import {
  Search, Plus, Edit2, Lock, Unlock, KeyRound,
  Users, UserCheck, UserX, ChevronLeft, ChevronRight,
  X, Eye, EyeOff, Shield,
} from 'lucide-react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';

// ─── Types ───────────────────────────────────────────────────────────────────

interface UserRole { role: { id: string; code: string; name: string } }
interface UserItem {
  id: string; email: string; fullName: string; phone?: string;
  isActive: boolean; lastLoginAt?: string; createdAt: string;
  orgUnit?: { id: string; name: string } | null;
  userRoles: UserRole[];
}
interface OrgUnit { id: string; name: string; code: string }
interface Role    { id: string; code: string; name: string }

// ─── Field component ─────────────────────────────────────────────────────────

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground mb-1">{label}</p>
      {children}
    </div>
  );
}

// ─── User modal (create / edit) ───────────────────────────────────────────────

function UserModal({
  user, orgUnits, roles, onClose,
}: {
  user?: UserItem;
  orgUnits: OrgUnit[];
  roles: Role[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const isEdit = !!user;

  const [form, setForm] = useState({
    email: user?.email ?? '',
    fullName: user?.fullName ?? '',
    phone: user?.phone ?? '',
    orgUnitId: user?.orgUnit?.id ?? '',
    password: '',
    roleIds: user?.userRoles.map((ur) => ur.role.id) ?? [],
  });
  const [showPwd, setShowPwd] = useState(false);

  const set = (k: keyof typeof form, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const toggleRole = (roleId: string) => {
    setForm((f) => ({
      ...f,
      roleIds: f.roleIds.includes(roleId)
        ? f.roleIds.filter((r) => r !== roleId)
        : [...f.roleIds, roleId],
    }));
  };

  const createMutation = useMutation({
    mutationFn: () => api.post('/users', {
      email: form.email, fullName: form.fullName, phone: form.phone || undefined,
      orgUnitId: form.orgUnitId || undefined, password: form.password,
      roleIds: form.roleIds,
    }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('Tạo người dùng thành công');
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      await api.patch(`/users/${user!.id}`, {
        fullName: form.fullName, phone: form.phone || undefined,
        orgUnitId: form.orgUnitId || undefined,
      });
      // Đồng bộ roles: thêm mới + xoá cũ
      const oldRoleIds = user!.userRoles.map((ur) => ur.role.id);
      const toAdd = form.roleIds.filter((r) => !oldRoleIds.includes(r));
      const toRemove = oldRoleIds.filter((r) => !form.roleIds.includes(r));
      await Promise.all([
        ...toAdd.map((rid) => api.post(`/users/${user!.id}/roles/${rid}`)),
        ...toRemove.map((rid) => api.delete(`/users/${user!.id}/roles/${rid}`)),
      ]);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('Cập nhật thành công');
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const isPending = createMutation.isPending || updateMutation.isPending;
  const canSubmit = form.fullName && form.email && (!isEdit ? form.password.length >= 8 : true);

  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="font-semibold">{isEdit ? 'Chỉnh sửa người dùng' : 'Tạo người dùng mới'}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Họ và tên *">
              <Input className="rounded-xl" placeholder="Nguyễn Văn A" value={form.fullName}
                onChange={(e) => set('fullName', e.target.value)} />
            </Field>
            <Field label="Email *">
              <Input className="rounded-xl" placeholder="user@bank.com" type="email"
                value={form.email} disabled={isEdit}
                onChange={(e) => set('email', e.target.value)} />
            </Field>
            <Field label="Số điện thoại">
              <Input className="rounded-xl" placeholder="0912345678" value={form.phone}
                onChange={(e) => set('phone', e.target.value)} />
            </Field>
            <Field label="Đơn vị / Chi nhánh">
              <select className="w-full text-sm border rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                value={form.orgUnitId} onChange={(e) => set('orgUnitId', e.target.value)}>
                <option value="">-- Không chọn --</option>
                {orgUnits.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </Field>
          </div>

          {!isEdit && (
            <Field label="Mật khẩu * (ít nhất 8 ký tự)">
              <div className="relative">
                <Input className="rounded-xl pr-10" placeholder="••••••••"
                  type={showPwd ? 'text' : 'password'}
                  value={form.password} onChange={(e) => set('password', e.target.value)} />
                <button className="absolute right-3 top-2.5 text-muted-foreground"
                  onClick={() => setShowPwd(!showPwd)} type="button">
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
          )}

          {/* Roles */}
          <Field label="Vai trò">
            <div className="grid grid-cols-2 gap-2 mt-1">
              {roles.map((role) => {
                const active = form.roleIds.includes(role.id);
                return (
                  <button key={role.id} type="button"
                    onClick={() => toggleRole(role.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm transition-all ${
                      active ? 'border-primary bg-primary/5 text-primary font-medium' : 'border-muted text-muted-foreground hover:border-primary/30'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-all ${
                      active ? 'border-primary bg-primary' : 'border-muted-foreground/30'
                    }`}>
                      {active && <svg viewBox="0 0 10 8" fill="none" className="w-2.5"><path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round"/></svg>}
                    </div>
                    {role.name}
                  </button>
                );
              })}
            </div>
          </Field>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t flex gap-2 justify-end">
          <Button variant="ghost" size="sm" className="rounded-lg" onClick={onClose}>Huỷ</Button>
          <Button size="sm" className="rounded-lg gap-1.5" disabled={!canSubmit || isPending}
            onClick={() => isEdit ? updateMutation.mutate() : createMutation.mutate()}
          >
            {isEdit ? 'Lưu thay đổi' : 'Tạo người dùng'}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Reset password modal ─────────────────────────────────────────────────────

function ResetPasswordModal({ user, onClose }: { user: UserItem; onClose: () => void }) {
  const qc = useQueryClient();
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const mutation = useMutation({
    mutationFn: () => api.patch(`/users/${user.id}`, { password }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('Đã đặt lại mật khẩu');
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Đặt lại mật khẩu</h2>
          <button onClick={onClose}><X className="h-4 w-4 text-muted-foreground" /></button>
        </div>
        <p className="text-sm text-muted-foreground">Đặt lại mật khẩu cho <strong>{user.fullName}</strong></p>
        <div className="relative">
          <Input className="rounded-xl pr-10" placeholder="Mật khẩu mới (≥8 ký tự)"
            type={showPwd ? 'text' : 'password'}
            value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="absolute right-3 top-2.5 text-muted-foreground"
            onClick={() => setShowPwd(!showPwd)} type="button">
            {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" className="rounded-lg" onClick={onClose}>Huỷ</Button>
          <Button size="sm" className="rounded-lg gap-1.5 bg-amber-600 hover:bg-amber-700"
            disabled={password.length < 8 || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            <KeyRound className="h-3.5 w-3.5" /> Đặt lại
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

const PAGE_SIZE = 15;

export default function UsersAdminPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<{ type: 'create' | 'edit' | 'reset'; user?: UserItem } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', appliedSearch, page],
    queryFn: () =>
      api.get<{ data: UserItem[]; meta: { total: number; page: number; pageSize: number } }>(
        '/users', { params: { search: appliedSearch || undefined, page, pageSize: PAGE_SIZE } },
      ).then((r) => r.data),
  });

  const { data: orgUnits = [] } = useQuery({
    queryKey: ['org-units'],
    queryFn: () =>
      api.get<{ data: OrgUnit[] }>('/org-units').then((r) => r.data.data ?? []),
  });

  const { data: roles = [] } = useQuery({
    queryKey: ['roles-all'],
    queryFn: () =>
      api.get<{ data: Role[] }>('/admin/roles').then((r) => r.data.data ?? []),
  });

  const toggleActive = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch(`/users/${id}`, { isActive }),
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success(vars.isActive ? 'Đã kích hoạt tài khoản' : 'Đã khoá tài khoản');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const doSearch = useCallback(() => {
    setAppliedSearch(search);
    setPage(1);
  }, [search]);

  const users = data?.data ?? [];
  const total = data?.meta?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Quản lý người dùng</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Tạo, chỉnh sửa, phân quyền và quản lý tài khoản
          </p>
        </div>
        <Button className="gap-1.5 rounded-xl" onClick={() => setModal({ type: 'create' })}>
          <Plus className="h-4 w-4" /> Tạo người dùng
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Tổng tài khoản', value: total, icon: <Users className="h-4 w-4" />, cls: 'text-blue-600 bg-blue-50' },
          { label: 'Đang hoạt động', value: users.filter((u) => u.isActive).length, icon: <UserCheck className="h-4 w-4" />, cls: 'text-emerald-600 bg-emerald-50' },
          { label: 'Đã khoá', value: users.filter((u) => !u.isActive).length, icon: <UserX className="h-4 w-4" />, cls: 'text-red-600 bg-red-50' },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border shadow-sm p-4 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${s.cls}`}>{s.icon}</div>
            <div>
              <p className="text-2xl font-bold">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9 rounded-xl" placeholder="Tìm theo tên hoặc email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && doSearch()}
          />
        </div>
        <Button variant="outline" className="rounded-xl" onClick={doSearch}>Tìm kiếm</Button>
        {appliedSearch && (
          <Button variant="ghost" className="rounded-xl gap-1" onClick={() => { setSearch(''); setAppliedSearch(''); setPage(1); }}>
            <X className="h-3.5 w-3.5" /> Xoá bộ lọc
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/30">
              {['Người dùng', 'Đơn vị', 'Vai trò', 'Trạng thái', 'Đăng nhập cuối', 'Thao tác'].map((h) => (
                <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading && Array.from({ length: 6 }).map((_, i) => (
              <tr key={i} className="border-b">
                {Array.from({ length: 6 }).map((_, j) => (
                  <td key={j} className="px-4 py-3"><Skeleton className="h-5 rounded-lg" /></td>
                ))}
              </tr>
            ))}
            {!isLoading && users.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-16 text-muted-foreground">
                  <Users className="h-10 w-10 mx-auto mb-2 opacity-20" />
                  <p>Không tìm thấy người dùng nào</p>
                </td>
              </tr>
            )}
            {!isLoading && users.map((user) => (
              <tr key={user.id} className="border-b hover:bg-muted/20 transition-colors group">
                {/* Người dùng */}
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 text-white flex items-center justify-center text-xs font-bold shrink-0">
                      {user.fullName.charAt(0)}
                    </div>
                    <div>
                      <p className="font-medium">{user.fullName}</p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                      {user.phone && <p className="text-xs text-muted-foreground">{user.phone}</p>}
                    </div>
                  </div>
                </td>

                {/* Đơn vị */}
                <td className="px-4 py-3">
                  <span className="text-sm text-muted-foreground">{user.orgUnit?.name ?? '—'}</span>
                </td>

                {/* Vai trò */}
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {user.userRoles.length === 0
                      ? <span className="text-xs text-muted-foreground/50">Chưa có</span>
                      : user.userRoles.map((ur) => (
                        <span key={ur.role.code}
                          className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 font-medium">
                          <Shield className="h-2.5 w-2.5" />
                          {ur.role.name}
                        </span>
                      ))
                    }
                  </div>
                </td>

                {/* Trạng thái */}
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                    user.isActive
                      ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                      : 'bg-red-100 text-red-600 border border-red-200'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${user.isActive ? 'bg-emerald-500' : 'bg-red-500'}`} />
                    {user.isActive ? 'Hoạt động' : 'Đã khoá'}
                  </span>
                </td>

                {/* Đăng nhập cuối */}
                <td className="px-4 py-3 text-xs text-muted-foreground">
                  {user.lastLoginAt
                    ? format(new Date(user.lastLoginAt), 'dd/MM/yy HH:mm', { locale: vi })
                    : <span className="text-muted-foreground/40">—</span>}
                </td>

                {/* Thao tác */}
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button title="Chỉnh sửa"
                      className="p-1.5 rounded-lg hover:bg-blue-50 hover:text-blue-600 text-muted-foreground transition-colors"
                      onClick={() => setModal({ type: 'edit', user })}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button title="Đặt lại mật khẩu"
                      className="p-1.5 rounded-lg hover:bg-amber-50 hover:text-amber-600 text-muted-foreground transition-colors"
                      onClick={() => setModal({ type: 'reset', user })}
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                    </button>
                    <button
                      title={user.isActive ? 'Khoá tài khoản' : 'Kích hoạt'}
                      className={`p-1.5 rounded-lg transition-colors text-muted-foreground ${
                        user.isActive ? 'hover:bg-red-50 hover:text-red-600' : 'hover:bg-emerald-50 hover:text-emerald-600'
                      }`}
                      onClick={() => toggleActive.mutate({ id: user.id, isActive: !user.isActive })}
                    >
                      {user.isActive ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t bg-muted/10">
            <p className="text-xs text-muted-foreground">
              Hiển thị {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} trong {total} người dùng
            </p>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" className="h-7 w-7 p-0 rounded-lg"
                disabled={page === 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                const p = totalPages <= 7 ? i + 1 : page <= 4 ? i + 1 : page >= totalPages - 3 ? totalPages - 6 + i : page - 3 + i;
                return (
                  <Button key={p} variant={p === page ? 'default' : 'outline'} size="sm"
                    className="h-7 w-7 p-0 rounded-lg text-xs"
                    onClick={() => setPage(p)}>{p}
                  </Button>
                );
              })}
              <Button variant="outline" size="sm" className="h-7 w-7 p-0 rounded-lg"
                disabled={page === totalPages} onClick={() => setPage(page + 1)}>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {modal?.type === 'create' && (
        <UserModal orgUnits={orgUnits} roles={roles} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'edit' && modal.user && (
        <UserModal user={modal.user} orgUnits={orgUnits} roles={roles} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'reset' && modal.user && (
        <ResetPasswordModal user={modal.user} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
