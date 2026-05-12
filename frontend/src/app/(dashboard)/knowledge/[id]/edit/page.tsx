'use client';

export const dynamic = 'force-dynamic';

import { use, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { knowledgeApi } from '@/lib/api/knowledge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LinkButton } from '@/components/ui/link-button';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Loader2, X, Save, Eye, Code2, BookOpen, Plus } from 'lucide-react';

const ARTICLE_TYPES = [
  { value: 'HOW_TO',       label: 'Hướng dẫn sử dụng' },
  { value: 'FAQ',          label: 'FAQ' },
  { value: 'TROUBLESHOOT', label: 'Xử lý sự cố' },
  { value: 'POLICY',       label: 'Chính sách & Quy trình' },
  { value: 'KNOWN_ERROR',  label: 'Known Error' },
];

export default function EditKnowledgePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const qc = useQueryClient();

  const { data: article, isLoading } = useQuery({
    queryKey: ['knowledge', id],
    queryFn:  () => knowledgeApi.getArticle(id),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['knowledge-categories'],
    queryFn:  () => knowledgeApi.getCategories(),
  });

  const [title, setTitle]       = useState('');
  const [summary, setSummary]   = useState('');
  const [content, setContent]   = useState('');
  const [type, setType]         = useState('HOW_TO');
  const [categoryId, setCatId]  = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags]         = useState<string[]>([]);
  const [preview, setPreview]   = useState(false);

  useEffect(() => {
    if (article) {
      setTitle(article.title);
      setSummary(article.summary ?? '');
      setContent(article.content);
      setType(article.type);
      setCatId(article.category?.id ?? '');
      setTags(article.tags);
    }
  }, [article]);

  const updateMutation = useMutation({
    mutationFn: () =>
      knowledgeApi.updateArticle(id, {
        title, summary: summary || undefined, content,
        type, categoryId: categoryId || undefined, tags,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['knowledge', id] });
      void qc.invalidateQueries({ queryKey: ['knowledge'] });
      toast.success('Đã lưu thay đổi');
      router.push(`/knowledge/${id}`);
    },
    onError: () => toast.error('Lưu thất bại'),
  });

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !tags.includes(t)) setTags([...tags, t]);
    setTagInput('');
  };

  if (isLoading) {
    return (
      <div className="space-y-4 p-6">
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-[400px] w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full -m-6 bg-slate-50">

      {/* Top bar */}
      <div className="bg-teal-700 text-white px-5 py-2.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-white/20 flex items-center justify-center">
            <BookOpen className="h-3.5 w-3.5 text-white" />
          </div>
          <span className="text-sm font-semibold">Chỉnh sửa bài viết</span>
        </div>
        <div className="flex items-center gap-2">
          <LinkButton href={`/knowledge/${id}`} size="sm"
            className="h-7 text-xs gap-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg">
            <X className="h-3.5 w-3.5" /> Huỷ
          </LinkButton>
          <Button size="sm"
            className="h-7 text-xs gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white border-0 rounded-lg"
            disabled={updateMutation.isPending || !title.trim()}
            onClick={() => updateMutation.mutate()}
          >
            {updateMutation.isPending
              ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
              : <Save className="h-3.5 w-3.5" />}
            Lưu thay đổi
          </Button>
        </div>
      </div>

      {/* Body — same layout as new page */}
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
                  <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5 block">Loại</label>
                  <select value={type} onChange={(e) => setType(e.target.value)}
                    className="w-full h-9 text-sm border border-slate-200 rounded-lg px-3 bg-white focus:outline-none appearance-none cursor-pointer">
                    {ARTICLE_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5 block">Danh mục</label>
                  <select value={categoryId} onChange={(e) => setCatId(e.target.value)}
                    className="w-full h-9 text-sm border border-slate-200 rounded-lg px-3 bg-white focus:outline-none appearance-none cursor-pointer">
                    <option value="">-- Không có --</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5 block">Tags</label>
                  <div className="flex gap-1.5">
                    <Input className="flex-1 h-8 text-xs rounded-lg" placeholder="Thêm tag..."
                      value={tagInput} onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())} />
                    <Button size="sm" variant="outline" className="h-8 w-8 p-0 rounded-lg shrink-0" onClick={addTag}>
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {tags.map((t) => (
                      <button key={t}
                        className="flex items-center gap-1 text-[10px] bg-teal-50 text-teal-700 border border-teal-200 px-1.5 py-0.5 rounded-md hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors"
                        onClick={() => setTags(tags.filter((x) => x !== t))}>
                        #{t} <X className="h-2.5 w-2.5" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
              <div className="bg-slate-50 border-b px-4 py-2.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Tóm tắt</h3>
              </div>
              <div className="p-4">
                <textarea className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 resize-none focus:outline-none"
                  rows={4} placeholder="Mô tả ngắn gọn..."
                  value={summary} onChange={(e) => setSummary(e.target.value)} />
              </div>
            </div>
          </div>

          {/* Right: editor */}
          <div className="col-span-3">
            <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
              <div className="bg-slate-50 border-b px-4 py-2.5">
                <Input
                  className="border-0 bg-transparent text-base font-bold placeholder:text-slate-400 focus-visible:ring-0 px-0 h-auto"
                  placeholder="Tiêu đề bài viết *"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-1 px-3 py-1.5 border-b">
                <button className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-md ${!preview ? 'bg-teal-100 text-teal-700 font-medium' : 'text-slate-500 hover:bg-slate-100'}`}
                  onClick={() => setPreview(false)}>
                  <Code2 className="h-3 w-3" /> Soạn thảo
                </button>
                <button className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-md ${preview ? 'bg-teal-100 text-teal-700 font-medium' : 'text-slate-500 hover:bg-slate-100'}`}
                  onClick={() => setPreview(true)}>
                  <Eye className="h-3 w-3" /> Xem trước
                </button>
              </div>
              {preview ? (
                <div className="p-6 prose prose-sm prose-slate max-w-none min-h-[500px]
                  prose-headings:font-bold prose-code:bg-slate-100 prose-code:px-1 prose-code:rounded prose-code:text-xs
                  prose-pre:bg-slate-900 prose-pre:text-slate-100 prose-pre:rounded-xl
                  prose-blockquote:border-l-teal-400">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
                </div>
              ) : (
                <textarea
                  className="w-full text-sm font-mono border-0 px-6 py-4 resize-none focus:outline-none leading-relaxed min-h-[500px]"
                  value={content} onChange={(e) => setContent(e.target.value)} />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
