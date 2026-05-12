'use client';

export const dynamic = 'force-dynamic';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { knowledgeApi, type KnowledgeArticleSummary, type ArticleFilters } from '@/lib/api/knowledge';
import { usePermission } from '@/hooks/usePermission';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { LinkButton } from '@/components/ui/link-button';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  BookOpen, Search, Plus, Eye, ThumbsUp, Tag,
  ChevronRight, Filter, FileText, HelpCircle, Wrench,
  Bug, Shield, Layers, Clock,
} from 'lucide-react';
import Link from 'next/link';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const TYPE_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  HOW_TO:       { label: 'Hướng dẫn', icon: BookOpen,   color: 'bg-blue-50 text-blue-600 border-blue-100' },
  FAQ:          { label: 'FAQ',        icon: HelpCircle, color: 'bg-violet-50 text-violet-600 border-violet-100' },
  TROUBLESHOOT: { label: 'Xử lý sự cố', icon: Wrench,   color: 'bg-orange-50 text-orange-600 border-orange-100' },
  POLICY:       { label: 'Quy trình',  icon: FileText,   color: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
  KNOWN_ERROR:  { label: 'Known Error', icon: Bug,       color: 'bg-rose-50 text-rose-600 border-rose-100' },
};

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  DRAFT:     { label: 'Nháp',          color: 'bg-slate-100 text-slate-600' },
  REVIEW:    { label: 'Chờ duyệt',     color: 'bg-amber-100 text-amber-700' },
  PUBLISHED: { label: 'Đã xuất bản',   color: 'bg-emerald-100 text-emerald-700' },
  ARCHIVED:  { label: 'Lưu trữ',       color: 'bg-slate-100 text-slate-400' },
};

function TypeBadge({ type }: { type: string }) {
  const cfg = TYPE_CONFIG[type] ?? { label: type, icon: Layers, color: 'bg-slate-50 text-slate-600 border-slate-100' };
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${cfg.color}`}>
      <Icon className="h-2.5 w-2.5" />{cfg.label}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, color: 'bg-slate-100 text-slate-600' };
  return (
    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${cfg.color}`}>
      {cfg.label}
    </span>
  );
}

// ─── Article card ─────────────────────────────────────────────────────────────

function ArticleCard({ article }: { article: KnowledgeArticleSummary }) {
  const helpfulPct = article.helpfulCount + article.notHelpfulCount > 0
    ? Math.round(article.helpfulCount / (article.helpfulCount + article.notHelpfulCount) * 100)
    : null;

  return (
    <Link href={`/knowledge/${article.id}`}
      className="group bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all p-5 flex flex-col gap-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <TypeBadge type={article.type} />
          {article.status !== 'PUBLISHED' && <StatusBadge status={article.status} />}
        </div>
        <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5" />
      </div>

      <div>
        <p className="text-sm font-semibold text-slate-800 group-hover:text-primary transition-colors line-clamp-2 leading-snug">
          {article.title}
        </p>
        {article.summary && (
          <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">{article.summary}</p>
        )}
      </div>

      {article.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {article.tags.slice(0, 3).map((t) => (
            <span key={t} className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-md">
              #{t}
            </span>
          ))}
          {article.tags.length > 3 && (
            <span className="text-[10px] text-slate-400">+{article.tags.length - 3}</span>
          )}
        </div>
      )}

      <div className="flex items-center gap-3 pt-1 border-t border-slate-100 text-[11px] text-slate-400">
        <span className="flex items-center gap-1">
          <Eye className="h-3 w-3" />{article.viewCount}
        </span>
        {helpfulPct !== null && (
          <span className="flex items-center gap-1 text-emerald-600">
            <ThumbsUp className="h-3 w-3" />{helpfulPct}%
          </span>
        )}
        <span className="flex items-center gap-1 ml-auto">
          <Clock className="h-3 w-3" />
          {format(new Date(article.updatedAt), 'dd/MM/yyyy', { locale: vi })}
        </span>
        {article.category && (
          <span className="flex items-center gap-1">
            <Layers className="h-3 w-3" />{article.category.name}
          </span>
        )}
      </div>
    </Link>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const ALL_TYPES = ['HOW_TO', 'FAQ', 'TROUBLESHOOT', 'POLICY', 'KNOWN_ERROR'];

export default function KnowledgePage() {
  const canWrite  = usePermission('knowledge', 'write');
  const canReview = usePermission('knowledge', 'review');

  const [search, setSearch]     = useState('');
  const [type, setType]         = useState('');
  const [categoryId, setCat]    = useState('');
  const [status, setStatus]     = useState('');

  const filters: ArticleFilters = useMemo(() => ({
    search: search || undefined,
    type:   type || undefined,
    categoryId: categoryId || undefined,
    status: status || undefined,
    pageSize: 50,
  }), [search, type, categoryId, status]);

  const { data, isLoading } = useQuery({
    queryKey: ['knowledge', filters],
    queryFn:  () => knowledgeApi.getArticles(filters),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['knowledge-categories'],
    queryFn:  () => knowledgeApi.getCategories(),
  });

  const articles = data?.data ?? [];

  const stats = useMemo(() => ({
    total:     articles.length,
    published: articles.filter((a) => a.status === 'PUBLISHED').length,
    draft:     articles.filter((a) => a.status === 'DRAFT').length,
    review:    articles.filter((a) => a.status === 'REVIEW').length,
  }), [articles]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-600 flex items-center justify-center">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Cơ sở tri thức</h1>
            <p className="text-xs text-muted-foreground">Tìm kiếm hướng dẫn, quy trình và giải pháp sự cố</p>
          </div>
        </div>
        {canWrite && (
          <LinkButton href="/knowledge/new"
            className="gap-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white">
            <Plus className="h-3.5 w-3.5" /> Viết bài mới
          </LinkButton>
        )}
      </div>

      {/* Stats */}
      {(canWrite || canReview) && (
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Tổng bài viết', value: stats.total,     color: 'text-teal-600' },
            { label: 'Đã xuất bản',   value: stats.published, color: 'text-emerald-600' },
            { label: 'Chờ duyệt',     value: stats.review,    color: 'text-amber-600' },
            { label: 'Bản nháp',      value: stats.draft,     color: 'text-slate-500' },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl border shadow-sm px-4 py-3 flex items-center gap-3">
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <p className="text-xs text-muted-foreground leading-tight">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border shadow-sm p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            className="pl-9 h-9 text-sm rounded-lg"
            placeholder="Tìm kiếm bài viết, từ khoá..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="h-3.5 w-3.5 text-muted-foreground" />

          <select value={type} onChange={(e) => setType(e.target.value)}
            className="h-9 text-xs border border-slate-200 rounded-lg px-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer">
            <option value="">Tất cả loại</option>
            {ALL_TYPES.map((t) => (
              <option key={t} value={t}>{TYPE_CONFIG[t]?.label ?? t}</option>
            ))}
          </select>

          <select value={categoryId} onChange={(e) => setCat(e.target.value)}
            className="h-9 text-xs border border-slate-200 rounded-lg px-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer">
            <option value="">Tất cả danh mục</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          {(canWrite || canReview) && (
            <select value={status} onChange={(e) => setStatus(e.target.value)}
              className="h-9 text-xs border border-slate-200 rounded-lg px-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer">
              <option value="">Tất cả trạng thái</option>
              <option value="PUBLISHED">Đã xuất bản</option>
              <option value="REVIEW">Chờ duyệt</option>
              <option value="DRAFT">Bản nháp</option>
              <option value="ARCHIVED">Lưu trữ</option>
            </select>
          )}

          {(search || type || categoryId || status) && (
            <Button size="sm" variant="ghost" className="h-8 text-xs rounded-lg text-muted-foreground"
              onClick={() => { setSearch(''); setType(''); setCat(''); setStatus(''); }}>
              Xoá bộ lọc
            </Button>
          )}
        </div>
      </div>

      {/* Category quick-links */}
      {!categoryId && categories.length > 0 && !search && !type && !status && (
        <div className="flex gap-2 flex-wrap">
          {categories.map((cat) => (
            <button key={cat.id}
              className="flex items-center gap-1.5 text-xs bg-white border border-slate-200 rounded-full px-3 py-1.5 hover:bg-teal-50 hover:border-teal-200 hover:text-teal-700 transition-colors shadow-sm"
              onClick={() => setCat(cat.id)}
            >
              <Layers className="h-3 w-3" />
              {cat.name}
              {cat._count && <span className="text-slate-400">({cat._count.articles})</span>}
            </button>
          ))}
        </div>
      )}

      {/* Articles grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map((i) => <Skeleton key={i} className="h-44 w-full rounded-xl" />)}
        </div>
      ) : articles.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-xl border">
          <BookOpen className="h-12 w-12 mx-auto mb-3 text-teal-200" />
          <p className="text-sm font-medium text-slate-600">Không tìm thấy bài viết phù hợp</p>
          <p className="text-xs text-muted-foreground mt-1">Thử từ khoá khác hoặc xoá bộ lọc</p>
          {canWrite && (
            <LinkButton href="/knowledge/new" className="mt-4 gap-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg">
              <Plus className="h-3.5 w-3.5" /> Tạo bài viết đầu tiên
            </LinkButton>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {articles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      )}

      {data && (data.meta?.total ?? 0) > articles.length && (
        <p className="text-center text-xs text-muted-foreground">
          Hiển thị {articles.length}/{data.meta?.total ?? 0} bài viết
        </p>
      )}
    </div>
  );
}
