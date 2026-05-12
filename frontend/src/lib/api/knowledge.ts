import { api } from './axios';
import type { PaginatedResponse } from '@/types/common';

export interface KnowledgeCategory {
  id: string;
  name: string;
  description?: string | null;
  icon?: string | null;
  parentId?: string | null;
  orderIndex: number;
  _count?: { articles: number };
  children?: KnowledgeCategory[];
}

export interface KnowledgeArticleSummary {
  id: string;
  articleNo: string;
  title: string;
  summary?: string | null;
  type: string;
  status: string;
  tags: string[];
  viewCount: number;
  helpfulCount: number;
  notHelpfulCount: number;
  publishedAt?: string | null;
  updatedAt: string;
  category?: { id: string; name: string; icon?: string | null } | null;
  author: { id: string; fullName: string };
}

export interface KnowledgeArticle extends KnowledgeArticleSummary {
  content: string;
  reviewedBy?: string | null;
  archivedAt?: string | null;
  createdAt: string;
  reviewer?: { id: string; fullName: string } | null;
  myFeedback?: { helpful: boolean } | null;
}

export interface ArticleVersion {
  id: string;
  version: number;
  title: string;
  content: string;
  note?: string | null;
  createdAt: string;
  author: { id: string; fullName: string };
}

export interface ArticleFilters {
  search?: string;
  status?: string;
  type?: string;
  categoryId?: string;
  tag?: string;
  page?: number;
  pageSize?: number;
}

export const knowledgeApi = {
  // Categories
  getCategories: () =>
    api.get<{ data: KnowledgeCategory[] }>('/knowledge/categories').then((r) => r.data.data ?? []),

  createCategory: (data: { name: string; description?: string; icon?: string; parentId?: string }) =>
    api.post('/knowledge/categories', data),

  updateCategory: (id: string, data: Partial<{ name: string; description: string; icon: string }>) =>
    api.patch(`/knowledge/categories/${id}`, data),

  deleteCategory: (id: string) =>
    api.delete(`/knowledge/categories/${id}`),

  // Articles
  getArticles: (filters?: ArticleFilters) =>
    api.get<PaginatedResponse<KnowledgeArticleSummary>>('/knowledge', { params: filters })
      .then((r) => r.data),

  getArticle: (id: string) =>
    api.get<{ data: KnowledgeArticle }>(`/knowledge/${id}`).then((r) => r.data.data),

  createArticle: (data: {
    title: string; content: string; summary?: string;
    categoryId?: string; type?: string; tags?: string[];
  }) => api.post<{ data: KnowledgeArticle }>('/knowledge', data).then((r) => r.data.data),

  updateArticle: (id: string, data: Partial<{
    title: string; content: string; summary: string;
    categoryId: string; type: string; tags: string[];
  }>) => api.patch<{ data: KnowledgeArticle }>(`/knowledge/${id}`, data).then((r) => r.data.data),

  transition: (id: string, toStatus: string, note?: string) =>
    api.post(`/knowledge/${id}/transition`, { toStatus, note }),

  getVersions: (id: string) =>
    api.get<{ data: ArticleVersion[] }>(`/knowledge/${id}/versions`).then((r) => r.data.data ?? []),

  submitFeedback: (id: string, helpful: boolean, comment?: string) =>
    api.post(`/knowledge/${id}/feedback`, { helpful, comment }),

  suggest: (q: string) =>
    api.get<{ data: { id: string; articleNo: string; title: string; type: string }[] }>(
      '/knowledge/suggest', { params: { q } },
    ).then((r) => r.data.data ?? []),
};
