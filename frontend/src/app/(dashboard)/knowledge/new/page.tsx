'use client';

export const dynamic = 'force-dynamic';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation } from '@tanstack/react-query';
import { knowledgeApi } from '@/lib/api/knowledge';
import { usePermission } from '@/hooks/usePermission';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LinkButton } from '@/components/ui/link-button';
import { getErrorMessage } from '@/lib/api/axios';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Loader2, X, Save, Send, Eye, Code2, BookOpen, Tag as TagIcon, Plus, CheckCircle,
} from 'lucide-react';

const ARTICLE_TYPES = [
  { value: 'HOW_TO',       label: 'Hướng dẫn sử dụng' },
  { value: 'FAQ',          label: 'FAQ' },
  { value: 'TROUBLESHOOT', label: 'Xử lý sự cố' },
  { value: 'POLICY',       label: 'Chính sách & Quy trình' },
  { value: 'KNOWN_ERROR',  label: 'Known Error' },
];

export default function NewKnowledgePage() {
  const router = useRouter();
  const canReview = usePermission('knowledge', 'review');

  const [title, setTitle]       = useState('');
  const [summary, setSummary]   = useState('');
  const [content, setContent]   = useState(`## Mô tả vấn đề\n\n\n## Giải pháp\n\n### Bước 1\n\n### Bước 2\n\n## Lưu ý\n\n`);
  const [type, setType]         = useState('HOW_TO');
  const [categoryId, setCatId]  = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags]         = useState<string[]>([]);
  const [preview, setPreview]   = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ['knowledge-categories'],
    queryFn:  () => knowledgeApi.getCategories(),
  });

  const createMutation = useMutation({
    mutationFn: (target: 'DRAFT' | 'REVIEW' | 'PUBLISHED') =>
      knowledgeApi.createArticle({
        title, summary: summary || undefined, content,
        type, categoryId: categoryId || undefined, tags,
      }).then(async (article) => {
        if (target !== 'DRAFT') {
          await knowledgeApi.transition(article.id, target);
        }
        return article;
      }),
    onSuccess: (article, target) => {
      const msg = target === 'DRAFT' ? 'Đã lưu bản nháp' : target === 'PUBLISHED' ? 'Đã xuất bản bài viết' : 'Đã gửi bài viết đi duyệt';
      toast.success(msg);
      router.push(`/knowledge/${article.id}`);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !tags.includes(t)) {
      setTags([...tags, t]);
    }
    setTagInput('');
  };

  return (
    <div className="flex flex-col h-full -m-6 bg-slate-50">

      {/* Top bar */}
      <div className="bg-teal-700 text-white px-5 py-2.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center shrink-0">
            <BookOpen className="h-3.5 w-3.5 text-white" />
          </div>
          <span className="text-sm font-semibold tracking-wide">Viết bài mới</span>
        </div>
        <div className="flex items-center gap-2">
          <LinkButton href="/knowledge" size="sm"
            className="h-7 text-xs gap-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg">
            <X className="h-3.5 w-3.5" /> Thoát
          </LinkButton>
          <Button size="sm" variant="outline"
            className="h-7 text-xs gap-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg"
            disabled={createMutation.isPending || !title.trim()}
            title={!title.trim() ? 'Vui lòng nhập tiêu đề bài viết' : undefined}
            onClick={() => createMutation.mutate('DRAFT')}
          >
            <Save className="h-3.5 w-3.5" /> Lưu nháp
          </Button>
          <Button size="sm"
            className="h-7 text-xs gap-1.5 bg-amber-500 hover:bg-amber-600 text-white border-0 rounded-lg"
            disabled={createMutation.isPending || !title.trim() || !content.trim()}
            title={!title.trim() ? 'Vui lòng nhập tiêu đề bài viết' : undefined}
            onClick={() => createMutation.mutate('REVIEW')}
          >
            {createMutation.isPending
              ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
              : <Send className="h-3.5 w-3.5" />}
            Gửi duyệt
          </Button>
          {canReview && (
            <Button size="sm"
              className="h-7 text-xs gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white border-0 rounded-lg"
              disabled={createMutation.isPending || !title.trim() || !content.trim()}
              title={!title.trim() ? 'Vui lòng nhập tiêu đề bài viết' : undefined}
              onClick={() => createMutation.mutate('PUBLISHED')}
            >
              {createMutation.isPending
                ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                : <CheckCircle className="h-3.5 w-3.5" />}
              Xuất bản ngay
            </Button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-auto px-6 py-5">
        <div className="max-w-6xl grid grid-cols-5 gap-5">

          {/* Left: metadata */}
          <div className="col-span-2 space-y-4">

            <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
              <div className="bg-teal-50 border-b border-teal-100 px-4 py-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-teal-700">Phân loại</h3>
              </div>
              <div className="p-4 space-y-4">
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5 block">
                    Loại bài viết <span className="text-rose-500">*</span>
                  </label>
                  <select value={type} onChange={(e) => setType(e.target.value)}
                    className="w-full h-9 text-sm border border-slate-200 rounded-lg px-3 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 appearance-none cursor-pointer">
                    {ARTICLE_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5 block">
                    Danh mục
                  </label>
                  <select value={categoryId} onChange={(e) => setCatId(e.target.value)}
                    className="w-full h-9 text-sm border border-slate-200 rounded-lg px-3 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 appearance-none cursor-pointer">
                    <option value="">-- Không có --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5 block">
                    Tags
                  </label>
                  <div className="flex gap-1.5">
                    <Input
                      className="flex-1 h-8 text-xs rounded-lg"
                      placeholder="Nhập tag và Enter..."
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                    />
                    <Button size="sm" variant="outline" className="h-8 w-8 p-0 rounded-lg shrink-0"
                      onClick={addTag}>
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {tags.map((t) => (
                        <button key={t}
                          className="flex items-center gap-1 text-[10px] bg-teal-50 text-teal-700 border border-teal-200 px-1.5 py-0.5 rounded-md hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors"
                          onClick={() => setTags(tags.filter((x) => x !== t))}
                        >
                          #{t} <X className="h-2.5 w-2.5" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
              <div className="bg-slate-50 border-b px-4 py-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Tóm tắt</h3>
              </div>
              <div className="p-4">
                <textarea
                  className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 placeholder:text-slate-400"
                  rows={4}
                  placeholder="Mô tả ngắn gọn bài viết (hiển thị trong danh sách)..."
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                />
              </div>
            </div>

            {/* Markdown cheat sheet */}
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 text-[11px] text-slate-500 space-y-1.5">
              <p className="font-semibold text-slate-600 mb-2">Markdown cơ bản</p>
              {[
                ['## Tiêu đề 2', 'Heading lớn'],
                ['### Tiêu đề 3', 'Heading nhỏ'],
                ['**in đậm**', 'In đậm'],
                ['`code inline`', 'Code'],
                ['```\\ncode block\\n```', 'Code block'],
                ['- mục', 'Danh sách'],
                ['> chú ý', 'Blockquote'],
                ['| col |', 'Bảng'],
              ].map(([syntax, desc]) => (
                <div key={syntax} className="flex justify-between gap-2">
                  <code className="bg-white px-1 rounded text-slate-600 font-mono">{syntax}</code>
                  <span className="text-slate-400">{desc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: editor */}
          <div className="col-span-3 space-y-4">
            <div className={`bg-white rounded-xl shadow-sm overflow-hidden border-2 transition-colors ${!title.trim() ? 'border-rose-300' : 'border-transparent border'}`}>
              <div className="bg-slate-50 border-b px-4 py-2.5">
                <Input
                  className="border-0 bg-transparent text-base font-bold placeholder:text-rose-300 focus-visible:ring-0 px-0 h-auto"
                  placeholder="✏️ Tiêu đề bài viết (bắt buộc) *"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  autoFocus
                />
              </div>

              {/* Toolbar */}
              <div className="flex items-center gap-1 px-3 py-1.5 border-b bg-white">
                <button
                  className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-md transition-colors ${!preview ? 'bg-teal-100 text-teal-700 font-medium' : 'text-slate-500 hover:bg-slate-100'}`}
                  onClick={() => setPreview(false)}
                >
                  <Code2 className="h-3 w-3" /> Soạn thảo
                </button>
                <button
                  className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-md transition-colors ${preview ? 'bg-teal-100 text-teal-700 font-medium' : 'text-slate-500 hover:bg-slate-100'}`}
                  onClick={() => setPreview(true)}
                >
                  <Eye className="h-3 w-3" /> Xem trước
                </button>
                <span className="ml-auto text-[10px] text-slate-400">{content.length} ký tự</span>
              </div>

              {/* Editor / Preview */}
              {preview ? (
                <div className="p-6 prose prose-sm prose-slate max-w-none min-h-[500px]
                  prose-headings:font-bold prose-headings:text-slate-800
                  prose-code:bg-slate-100 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-xs
                  prose-pre:bg-slate-900 prose-pre:text-slate-100 prose-pre:rounded-xl
                  prose-blockquote:border-l-teal-400 prose-blockquote:text-slate-500
                  prose-table:text-sm prose-th:bg-slate-50">
                  {content ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
                  ) : (
                    <p className="text-muted-foreground italic">Chưa có nội dung...</p>
                  )}
                </div>
              ) : (
                <textarea
                  className="w-full text-sm font-mono border-0 px-6 py-4 resize-none focus:outline-none leading-relaxed min-h-[500px] bg-white placeholder:text-slate-400"
                  placeholder="Nhập nội dung bài viết bằng Markdown..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
