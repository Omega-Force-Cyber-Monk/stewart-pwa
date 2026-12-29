import { baseApi } from '../baseApi';

export const personas = ['main', 'women', 'couple', 'senior', 'spanish'] as const;
export type Persona = typeof personas[number];
export interface Article {
  id: string; slug: string; title: string; excerpt: string; bodyHtml: string;
  persona: Persona; coverImageUrl: string | null; author: string | null;
  seoTitle: string | null; metaDescription: string | null; canonicalUrl: string | null;
  ogImage: string | null; publishedAt: string | null; updatedAt: string; status?: string;
}
type Page = { items: Article[]; total: number; page: number; limit: number };
type Edits = Pick<Article, 'title' | 'excerpt' | 'persona' | 'seoTitle' | 'metaDescription' | 'slug'>;
export const blogApi = baseApi.injectEndpoints({
  endpoints: build => ({
    blogList: build.query<Page, { persona?: string; page?: number; limit?: number }>({ query: params => ({ url: '/blog/articles', params }), providesTags: ['Blog'] }),
    blogArticle: build.query<Article, string>({ query: slug => `/blog/articles/${encodeURIComponent(slug)}`, providesTags: ['Blog'] }),
    adminBlogList: build.query<Article[], string>({ query: status => ({ url: '/admin/blog/articles', params: { status } }), providesTags: ['Blog'] }),
    adminBlogArticle: build.query<Article, string>({ query: id => `/admin/blog/articles/${encodeURIComponent(id)}`, providesTags: ['Blog'] }),
    editBlogArticle: build.mutation<Article, { id: string; data: Edits }>({ query: ({ id, data }) => ({ url: `/admin/blog/articles/${encodeURIComponent(id)}`, method: 'PATCH', body: data }), invalidatesTags: ['Blog'] }),
    transitionBlogArticle: build.mutation<Article, { id: string; action: 'approve' | 'reject' | 'unpublish' }>({ query: ({ id, action }) => ({ url: `/admin/blog/articles/${encodeURIComponent(id)}/${action}`, method: 'POST' }), invalidatesTags: ['Blog'] }),
  }),
});
export const { useBlogListQuery, useBlogArticleQuery, useAdminBlogListQuery, useAdminBlogArticleQuery, useEditBlogArticleMutation, useTransitionBlogArticleMutation } = blogApi;
