'use client';

export const dynamic = 'force-dynamic';

import { use, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { knowledgeApi } from '@/lib/api/knowledge';
import { usePermission } from '@/hooks/usePermission';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { LinkButton } from '@/components/ui/link-button';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  ArrowLeft, ThumbsUp, ThumbsDown, Eye, Clock, User,
  Layers, Tag, Pencil, CheckCircle, Archive, History,
  BookOpen, Share2,
} from 'lucide-react';

const STATUS_ACTIONS: Record<string, { label: string; next: string; color: string }[]> = {
  DRAFT:     [{ label: 'Gửi duyệt', next: 'REVIEW',    color: 'bg-amber-500 hover:bg-amber-600 text-white' }],
  REVIEW:    [
    { label: 'Xuất bản',   next: 'PUBLISHED', color: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
    { label: 'Trả về nháp', next: 'DRAFT',    color: 'bg-slate-200 hover:bg-slate-300 text-slate-700' },
  ],
  PUBLISHED: [{ label: 'Lưu trữ', next: 'ARCHIVED', color: 'bg-slate-500 hover:bg-slate-600 text-white' }],
  ARCHIVED:  [{ label: 'Phục hồi', next: 'DRAFT',    color: 'bg-teal-600 hover:bg-teal-700 text-white' }],
};

const TYPE_LABEL: Record<string, string> = {
  HOW_TO:       'Hướng dẫn',
  FAQ:          'FAQ',
  TROUBLESHOOT: 'Xử lý sự cố',
  POLICY:       'Quy trình',
  KNOWN_ERROR:  'Known Error',
};

export default function KnowledgeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const canWrite  = usePermission('knowledge', 'write');
  const canReview = usePermission('knowledge', 'review');

  const [showVersions, setShowVersions] = useState(false);

  const { data: article, isLoading } = useQuery({
    queryKey: ['knowledge', id],
    queryFn:  () => knowledgeApi.getArticle(id),
  });

  const { data: versions = [] } = useQuery({
    queryKey: ['knowledge', id, 'versions'],
    queryFn:  () => knowledgeApi.getVersions(id),
    enabled:  showVersions,
  });

  const transitionMutation = useMutation({
    mutationFn: ({ toStatus }: { toStatus: string }) =>
      knowledgeApi.transition(id, toStatus),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['knowledge', id] });
      void qc.invalidateQueries({ queryKey: ['knowledge'] });
      toast.success('Đã cập nhật trạng thái bài viết');
    },
    onError: () => toast.error('Thao tác thất bại'),
  });

  const feedbackMutation = useMutation({
    mutationFn: (helpful: boolean) => knowledgeApi.submitFeedback(id, helpful),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['knowledge', id] });
      toast.success('Cảm ơn phản hồi của bạn!');
    },
    onError: () => toast.error('Không thể gửi phản hồi'),
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4 py-6">
        <Skeleton className="h-8 w-1/2 rounded-xl" />
        <Skeleton className="h-6 w-full rounded-xl" />
        <Skeleton className="h-[400px] w-full rounded-2xl" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="text-center py-20 text-muted-foreground">
        <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-20" />
        <p>Bài viết không tồn tại</p>
        <LinkButton href="/knowledge" className="mt-4">Quay lại</LinkButton>
      </div>
    );
  }

  // DRAFT → REVIEW: tác giả (canWrite) và reviewer đều có thể gửi duyệt
  // Các transition khác (REVIEW→PUBLISHED, v.v.): chỉ reviewer
  const rawActions = STATUS_ACTIONS[article.status] ?? [];
  const actions = rawActions.filter((a) => {
    if (article.status === 'DRAFT' && a.next === 'REVIEW') return canWrite || canReview;
    return canReview;
  });
  const canEdit = canWrite && article.status !== 'ARCHIVED';
  const totalFeedback = article.helpfulCount + article.notHelpfulCount;
  const helpfulPct = totalFeedback > 0 ? Math.round(article.helpfulCount / totalFeedback * 100) : null;

  return (
    <div className="max-w-4xl mx-auto">

      {/* ── Breadcrumb & actions ──────────────────────────────── */}
      <div className="flex items-center justify-between gap-3 mb-5 flex-wrap">
        <LinkButton href="/knowledge" variant="ghost" size="sm" className="gap-1.5 text-xs rounded-lg h-8">
          <ArrowLeft className="h-3.5 w-3.5" /> Cơ sở tri thức
        </LinkButton>

        <div className="flex items-center gap-2">
          {canEdit && (
            <LinkButton href={`/knowledge/${id}/edit`} size="sm" variant="outline"
              className="gap-1.5 text-xs rounded-lg h-8">
              <Pencil className="h-3.5 w-3.5" /> Chỉnh sửa
            </LinkButton>
          )}
          {actions.map((a) => (
            <Button key={a.next} size="sm"
              className={`gap-1.5 text-xs rounded-lg h-8 ${a.color}`}
              disabled={transitionMutation.isPending}
              onClick={() => transitionMutation.mutate({ toStatus: a.next })}
            >
              {a.next === 'PUBLISHED' && <CheckCircle className="h-3.5 w-3.5" />}
              {a.next === 'ARCHIVED'  && <Archive className="h-3.5 w-3.5" />}
              {a.label}
            </Button>
          ))}
          <Button size="sm" variant="ghost" className="h-8 w-8 p-0 rounded-lg text-slate-400"
            onClick={() => setShowVersions(!showVersions)}>
            <History className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* ── Article header ─────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border shadow-sm p-6 mb-5">
        <div className="flex items-center gap-2 mb-3 flex-wrap">
          <span className="text-[10px] font-mono bg-slate-100 text-slate-500 px-2 py-0.5 rounded">
            {article.articleNo}
          </span>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-100 text-teal-700">
            {TYPE_LABEL[article.type] ?? article.type}
          </span>
          {article.status !== 'PUBLISHED' && (
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
              article.status === 'REVIEW' ? 'bg-amber-100 text-amber-700' :
              article.status === 'ARCHIVED' ? 'bg-slate-100 text-slate-500' :
              'bg-slate-100 text-slate-600'
            }`}>
              {article.status === 'DRAFT' ? 'Bản nháp' : article.status === 'REVIEW' ? 'Chờ duyệt' : 'Lưu trữ'}
            </span>
          )}
          {article.status === 'PUBLISHED' && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
              Đã xuất bản
            </span>
          )}
        </div>

        <h1 className="text-xl font-bold text-slate-800 leading-snug mb-2">{article.title}</h1>

        {article.summary && (
          <p className="text-sm text-slate-500 leading-relaxed mb-4 pb-4 border-b border-slate-100">
            {article.summary}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
          <span className="flex items-center gap-1">
            <User className="h-3 w-3" /> {article.author.fullName}
          </span>
          {article.category && (
            <span className="flex items-center gap-1">
              <Layers className="h-3 w-3" /> {article.category.name}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            Cập nhật {format(new Date(article.updatedAt), 'dd/MM/yyyy HH:mm', { locale: vi })}
          </span>
          <span className="flex items-center gap-1">
            <Eye className="h-3 w-3" /> {article.viewCount} lượt xem
          </span>
          {helpfulPct !== null && (
            <span className="flex items-center gap-1 text-emerald-600">
              <ThumbsUp className="h-3 w-3" /> {helpfulPct}% hữu ích ({totalFeedback} đánh giá)
            </span>
          )}
        </div>

        {article.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            <Tag className="h-3 w-3 text-slate-400 mt-0.5" />
            {article.tags.map((t) => (
              <span key={t} className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-md">
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
        {/* ── Main content ───────────────────────────────────── */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-2xl border shadow-sm p-6 prose prose-sm prose-slate max-w-none
            prose-headings:font-bold prose-headings:text-slate-800
            prose-h2:text-lg prose-h3:text-base
            prose-a:text-teal-600 prose-a:no-underline hover:prose-a:underline
            prose-code:bg-slate-100 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-slate-700 prose-code:text-xs
            prose-pre:bg-slate-900 prose-pre:text-slate-100 prose-pre:rounded-xl
            prose-blockquote:border-l-teal-400 prose-blockquote:text-slate-500
            prose-table:text-sm prose-th:bg-slate-50 prose-th:font-semibold
            prose-li:my-0.5">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {article.content}
            </ReactMarkdown>
          </div>
        </div>

        {/* ── Sidebar ────────────────────────────────────────── */}
        <div className="space-y-4">
          {/* Feedback */}
          {article.status === 'PUBLISHED' && (
            <div className="bg-white rounded-2xl border shadow-sm p-4 text-center space-y-3">
              <p className="text-xs font-semibold text-slate-600">Bài viết có hữu ích không?</p>
              <div className="flex gap-2 justify-center">
                <Button size="sm" variant="outline"
                  className={`flex-1 gap-1.5 rounded-lg text-xs h-9 ${article.myFeedback?.helpful === true ? 'border-emerald-400 bg-emerald-50 text-emerald-700' : ''}`}
                  onClick={() => feedbackMutation.mutate(true)}
                  disabled={feedbackMutation.isPending}
                >
                  <ThumbsUp className="h-3.5 w-3.5" /> Có ({article.helpfulCount})
                </Button>
                <Button size="sm" variant="outline"
                  className={`flex-1 gap-1.5 rounded-lg text-xs h-9 ${article.myFeedback?.helpful === false ? 'border-rose-400 bg-rose-50 text-rose-700' : ''}`}
                  onClick={() => feedbackMutation.mutate(false)}
                  disabled={feedbackMutation.isPending}
                >
                  <ThumbsDown className="h-3.5 w-3.5" /> Không ({article.notHelpfulCount})
                </Button>
              </div>
              {helpfulPct !== null && (
                <div className="w-full bg-slate-100 rounded-full h-1.5">
                  <div
                    className="bg-emerald-500 h-1.5 rounded-full transition-all"
                    style={{ width: `${helpfulPct}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Meta */}
          <div className="bg-white rounded-2xl border shadow-sm p-4 space-y-3 text-xs text-slate-600">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Thông tin</p>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-400">Tác giả</span>
                <span className="font-medium">{article.author.fullName}</span>
              </div>
              {article.reviewer && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Người duyệt</span>
                  <span className="font-medium">{article.reviewer.fullName}</span>
                </div>
              )}
              {article.publishedAt && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Xuất bản</span>
                  <span>{format(new Date(article.publishedAt), 'dd/MM/yyyy')}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-400">Loại</span>
                <span className="font-medium">{TYPE_LABEL[article.type] ?? article.type}</span>
              </div>
            </div>
          </div>

          {/* Version history */}
          {showVersions && (
            <div className="bg-white rounded-2xl border shadow-sm p-4 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400 mb-3">
                Lịch sử phiên bản
              </p>
              {versions.map((v) => (
                <div key={v.id} className="flex items-start gap-2 p-2 rounded-lg hover:bg-slate-50">
                  <div className="w-6 h-6 rounded-full bg-teal-100 text-teal-600 flex items-center justify-center text-[10px] font-bold shrink-0">
                    {v.version}
                  </div>
                  <div>
                    <p className="text-xs font-medium">{v.author.fullName}</p>
                    <p className="text-[10px] text-slate-400">{format(new Date(v.createdAt), 'dd/MM HH:mm')}</p>
                    {v.note && <p className="text-[10px] text-slate-500 mt-0.5 italic">{v.note}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
