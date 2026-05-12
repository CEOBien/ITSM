'use client';

export const dynamic = 'force-dynamic';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import {
  Shield, Plus, Pencil, Trash2, ChevronDown, ChevronRight,
  Users, Check, X, Save, Lock, Search,
} from 'lucide-react';
import Link from 'next/link';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Permission {
  id: string;
  resource: string;
  action: string;
  scope: string;
  description?: string | null;
}

interface Role {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  isSystem: boolean;
  rolePermissions: { permission: Permission }[];
  _count: { userRoles: number };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const RESOURCE_LABEL: Record<string, string> = {
  incident: 'Sự cố (Incident)',
  change:   'Yêu cầu thay đổi (Change)',
  user:     'Người dùng',
  config:   'Cấu hình hệ thống',
};

const ACTION_LABEL: Record<string, string> = {
  create:     'Tạo mới',
  read:       'Xem',
  update:     'Cập nhật',
  delete:     'Xoá',
  assign:     'Phân công',
  approve:    'Phê duyệt',
  close:      'Đóng',
  resolve:    'Giải quyết',
  escalate:   'Leo thang',
  implement:  'Triển khai',
  schedule:   'Lên lịch',
  manage:     'Quản lý',
  comment:    'Bình luận',
  rbac:       'Quản trị RBAC',
  sla:        'Cấu hình SLA',
  workflow:   'Cấu hình Workflow',
  notification: 'Cấu hình Thông báo',
};

const SCOPE_LABEL: Record<string, string> = {
  own:   'Của mình',
  group: 'Trong nhóm',
  all:   'Tất cả',
};

const SCOPE_COLOR: Record<string, string> = {
  own:   'bg-slate-100 text-slate-600',
  group: 'bg-blue-50 text-blue-600',
  all:   'bg-violet-50 text-violet-600',
};

function permKey(p: Permission) {
  return `${p.resource}:${p.action}:${p.scope}`;
}

// ─── Create/Edit Role Modal ───────────────────────────────────────────────────

function RoleModal({
  initial,
  onClose,
  onSave,
  isPending,
}: {
  initial?: { id: string; code: string; name: string; description?: string | null };
  onClose: () => void;
  onSave: (data: { code: string; name: string; description?: string }) => void;
  isPending: boolean;
}) {
  const isEdit = !!initial;
  const [code, setCode]   = useState(initial?.code ?? '');
  const [name, setName]   = useState(initial?.name ?? '');
  const [desc, setDesc]   = useState(initial?.description ?? '');

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center">
            <Shield className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-bold">{isEdit ? 'Chỉnh sửa role' : 'Tạo role mới'}</h2>
            <p className="text-xs text-muted-foreground">
              {isEdit ? 'Cập nhật tên và mô tả' : 'Định nghĩa role mới trong hệ thống'}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5 block">
              Mã role <span className="text-rose-500">*</span>
            </label>
            <Input
              className="h-9 text-sm font-mono"
              placeholder="VD: l1_agent, cab_member, security_admin..."
              value={code}
              onChange={(e) => setCode(e.target.value.toLowerCase().replace(/\s+/g, '_'))}
              disabled={isEdit}
            />
            {isEdit && <p className="text-[11px] text-slate-400 mt-1">Mã role không thể thay đổi sau khi tạo</p>}
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5 block">
              Tên hiển thị <span className="text-rose-500">*</span>
            </label>
            <Input
              className="h-9 text-sm"
              placeholder="VD: Nhân viên hỗ trợ L1, Thành viên CAB..."
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5 block">
              Mô tả
            </label>
            <Input
              className="h-9 text-sm"
              placeholder="Mô tả ngắn gọn vai trò này..."
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
          </div>
        </div>

        <div className="flex gap-2 justify-end pt-1">
          <Button variant="ghost" size="sm" className="rounded-lg" onClick={onClose}>Huỷ</Button>
          <Button
            size="sm"
            className="rounded-lg gap-1.5 bg-violet-600 hover:bg-violet-700 text-white"
            disabled={isPending || !code.trim() || !name.trim()}
            onClick={() => onSave({ code: code.trim(), name: name.trim(), description: desc.trim() || undefined })}
          >
            <Save className="h-3.5 w-3.5" />
            {isEdit ? 'Lưu thay đổi' : 'Tạo role'}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Permission checkbox grid ─────────────────────────────────────────────────

function PermissionGrid({
  allPermissions,
  selected,
  onChange,
}: {
  allPermissions: Permission[];
  selected: Set<string>;
  onChange: (id: string, checked: boolean) => void;
}) {
  const grouped = useMemo(() => {
    const map = new Map<string, Permission[]>();
    for (const p of allPermissions) {
      const key = p.resource;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(p);
    }
    return map;
  }, [allPermissions]);

  return (
    <div className="space-y-4">
      {[...grouped.entries()].map(([resource, perms]) => {
        const allChecked = perms.every((p) => selected.has(p.id));
        const someChecked = perms.some((p) => selected.has(p.id));

        return (
          <div key={resource} className="border border-slate-200 rounded-xl overflow-hidden">
            {/* Resource header */}
            <div className="flex items-center gap-2 bg-slate-50 px-3 py-2.5 border-b border-slate-200">
              <input
                type="checkbox"
                checked={allChecked}
                ref={(el) => { if (el) el.indeterminate = someChecked && !allChecked; }}
                onChange={(e) => perms.forEach((p) => onChange(p.id, e.target.checked))}
                className="w-3.5 h-3.5 accent-violet-600 cursor-pointer"
              />
              <span className="text-xs font-bold text-slate-700">
                {RESOURCE_LABEL[resource] ?? resource}
              </span>
              <span className="ml-auto text-[10px] text-slate-400">
                {perms.filter((p) => selected.has(p.id)).length}/{perms.length} quyền
              </span>
            </div>

            {/* Permission rows */}
            <div className="divide-y divide-slate-100">
              {perms.map((p) => (
                <label
                  key={p.id}
                  className="flex items-center gap-3 px-3 py-2 hover:bg-violet-50/40 cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={selected.has(p.id)}
                    onChange={(e) => onChange(p.id, e.target.checked)}
                    className="w-3.5 h-3.5 accent-violet-600 cursor-pointer shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-slate-700">
                      {ACTION_LABEL[p.action] ?? p.action}
                    </p>
                    {p.description && (
                      <p className="text-[10px] text-slate-400 truncate">{p.description}</p>
                    )}
                  </div>
                  <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-md shrink-0 ${SCOPE_COLOR[p.scope] ?? 'bg-slate-100 text-slate-600'}`}>
                    {SCOPE_LABEL[p.scope] ?? p.scope}
                  </span>
                  <code className="text-[10px] text-slate-400 font-mono shrink-0 hidden sm:block">
                    {permKey(p)}
                  </code>
                </label>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Role row ─────────────────────────────────────────────────────────────────

function RoleRow({
  role,
  allPermissions,
  onEdit,
  onDelete,
  onSavePermissions,
}: {
  role: Role;
  allPermissions: Permission[];
  onEdit: (role: Role) => void;
  onDelete: (role: Role) => void;
  onSavePermissions: (roleId: string, permissionIds: string[]) => void;
}) {
  const [expanded, setExpanded]   = useState(false);
  const [selected, setSelected]   = useState<Set<string>>(
    () => new Set(role.rolePermissions.map((rp) => rp.permission.id)),
  );
  const [isDirty, setDirty]       = useState(false);

  const handleToggle = (id: string, checked: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev);
      checked ? next.add(id) : next.delete(id);
      return next;
    });
    setDirty(true);
  };

  const handleSave = () => {
    onSavePermissions(role.id, [...selected]);
    setDirty(false);
  };

  const handleCancel = () => {
    setSelected(new Set(role.rolePermissions.map((rp) => rp.permission.id)));
    setDirty(false);
  };

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
      {/* Role header row */}
      <div
        className="flex items-center gap-3 px-4 py-3.5 cursor-pointer hover:bg-slate-50/70 transition-colors select-none"
        onClick={() => setExpanded((e) => !e)}
      >
        <div className={`flex items-center justify-center w-8 h-8 rounded-lg shrink-0 ${
          role.isSystem ? 'bg-amber-100 text-amber-600' : 'bg-violet-100 text-violet-600'
        }`}>
          <Shield className="h-4 w-4" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-slate-800">{role.name}</span>
            <code className="text-[10px] font-mono bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">
              {role.code}
            </code>
            {role.isSystem && (
              <span className="flex items-center gap-0.5 text-[10px] font-medium bg-amber-50 text-amber-600 border border-amber-200 px-1.5 py-0.5 rounded-full">
                <Lock className="h-2.5 w-2.5" /> Hệ thống
              </span>
            )}
          </div>
          {role.description && (
            <p className="text-[11px] text-slate-400 mt-0.5 truncate">{role.description}</p>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <Users className="h-3.5 w-3.5" />
            <span>{role._count.userRoles}</span>
          </div>
          <div className="text-xs text-slate-500">
            <span className="font-semibold text-violet-600">{role.rolePermissions.length}</span>
            <span className="text-slate-400"> quyền</span>
          </div>

          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <Button size="sm" variant="ghost"
              className="h-7 w-7 p-0 rounded-lg text-slate-400 hover:text-slate-700"
              onClick={() => onEdit(role)}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            {!role.isSystem && (
              <Button size="sm" variant="ghost"
                className="h-7 w-7 p-0 rounded-lg text-slate-400 hover:text-rose-600"
                onClick={() => onDelete(role)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>

          {expanded
            ? <ChevronDown className="h-4 w-4 text-slate-400" />
            : <ChevronRight className="h-4 w-4 text-slate-400" />}
        </div>
      </div>

      {/* Expanded: permission grid */}
      {expanded && (
        <div className="border-t border-slate-200 bg-slate-50/30 px-4 py-4 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Phân quyền cho role này
            </p>
            {isDirty && (
              <div className="flex items-center gap-2">
                <Button size="sm" variant="ghost" className="h-7 text-xs gap-1 rounded-lg" onClick={handleCancel}>
                  <X className="h-3 w-3" /> Huỷ
                </Button>
                <Button size="sm" className="h-7 text-xs gap-1 rounded-lg bg-violet-600 hover:bg-violet-700 text-white" onClick={handleSave}>
                  <Check className="h-3 w-3" /> Lưu thay đổi
                </Button>
              </div>
            )}
          </div>

          <PermissionGrid
            allPermissions={allPermissions}
            selected={selected}
            onChange={handleToggle}
          />

          {isDirty && (
            <div className="flex justify-end gap-2 pt-1">
              <Button size="sm" variant="ghost" className="h-8 text-xs gap-1.5 rounded-lg" onClick={handleCancel}>
                <X className="h-3.5 w-3.5" /> Huỷ bỏ
              </Button>
              <Button size="sm" className="h-8 text-xs gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white" onClick={handleSave}>
                <Save className="h-3.5 w-3.5" /> Lưu thay đổi
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function RolesAdminPage() {
  const qc = useQueryClient();
  const [search, setSearch]         = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing]       = useState<Role | null>(null);
  const [deleting, setDeleting]     = useState<Role | null>(null);

  const { data: rolesRaw, isLoading: rolesLoading } = useQuery({
    queryKey: ['admin', 'roles'],
    queryFn: () => api.get<{ data: Role[] }>('/admin/roles').then((r) => r.data.data ?? []),
  });

  const { data: permissionsRaw } = useQuery({
    queryKey: ['admin', 'permissions'],
    queryFn: () => api.get<{ data: Permission[] }>('/admin/permissions').then((r) => r.data.data ?? []),
  });

  const roles       = rolesRaw ?? [];
  const permissions = permissionsRaw ?? [];

  const filtered = useMemo(
    () => roles.filter((r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.code.toLowerCase().includes(search.toLowerCase()),
    ),
    [roles, search],
  );

  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin', 'roles'] });

  const createMutation = useMutation({
    mutationFn: (data: { code: string; name: string; description?: string }) =>
      api.post('/admin/roles', data),
    onSuccess: () => { invalidate(); setShowCreate(false); toast.success('Đã tạo role mới'); },
    onError: () => toast.error('Tạo role thất bại'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: string; name?: string; description?: string }) =>
      api.patch(`/admin/roles/${id}`, data),
    onSuccess: () => { invalidate(); setEditing(null); toast.success('Đã cập nhật role'); },
    onError: () => toast.error('Cập nhật thất bại'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/roles/${id}`),
    onSuccess: () => { invalidate(); setDeleting(null); toast.success('Đã xoá role'); },
    onError: () => toast.error('Xoá role thất bại'),
  });

  const setPermsMutation = useMutation({
    mutationFn: ({ roleId, permissionIds }: { roleId: string; permissionIds: string[] }) =>
      api.put(`/admin/roles/${roleId}/permissions`, { permissionIds }),
    onSuccess: () => { invalidate(); toast.success('Đã lưu phân quyền'); },
    onError: () => toast.error('Lưu phân quyền thất bại'),
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            Quản trị
          </Link>
          <span className="text-muted-foreground/50">/</span>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center">
              <Shield className="h-4 w-4" />
            </div>
            <h1 className="text-lg font-bold">Quản lý Role & Quyền</h1>
          </div>
        </div>
        <Button
          size="sm"
          className="gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white"
          onClick={() => setShowCreate(true)}
        >
          <Plus className="h-3.5 w-3.5" /> Tạo role mới
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Tổng role', value: roles.length, color: 'text-violet-600' },
          { label: 'Role hệ thống', value: roles.filter((r) => r.isSystem).length, color: 'text-amber-600' },
          { label: 'Tổng quyền', value: permissions.length, color: 'text-blue-600' },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border shadow-sm px-4 py-3 flex items-center gap-3">
            <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
        <Input
          className="pl-9 h-9 text-sm rounded-lg"
          placeholder="Tìm theo tên hoặc mã role..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Role list */}
      {rolesLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border text-muted-foreground">
          <Shield className="h-10 w-10 mx-auto mb-2 opacity-20" />
          <p className="text-sm">{search ? 'Không tìm thấy role phù hợp' : 'Chưa có role nào'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((role) => (
            <RoleRow
              key={role.id}
              role={role}
              allPermissions={permissions}
              onEdit={setEditing}
              onDelete={setDeleting}
              onSavePermissions={(roleId, permissionIds) =>
                setPermsMutation.mutate({ roleId, permissionIds })
              }
            />
          ))}
        </div>
      )}

      {/* Create modal */}
      {showCreate && (
        <RoleModal
          onClose={() => setShowCreate(false)}
          onSave={(data) => createMutation.mutate(data)}
          isPending={createMutation.isPending}
        />
      )}

      {/* Edit modal */}
      {editing && (
        <RoleModal
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={(data) => updateMutation.mutate({ id: editing.id, ...data })}
          isPending={updateMutation.isPending}
        />
      )}

      {/* Delete confirm */}
      {deleting && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
                <Trash2 className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold">Xoá role</h2>
                <p className="text-xs text-muted-foreground">Thao tác không thể hoàn tác</p>
              </div>
            </div>
            <p className="text-sm text-slate-600">
              Bạn có chắc muốn xoá role{' '}
              <strong className="text-slate-800">{deleting.name}</strong>?
              Người dùng đang có role này sẽ mất quyền tương ứng.
            </p>
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" size="sm" className="rounded-lg" onClick={() => setDeleting(null)}>Huỷ</Button>
              <Button
                size="sm"
                className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white gap-1.5"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleting.id)}
              >
                <Trash2 className="h-3.5 w-3.5" /> Xoá role
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
