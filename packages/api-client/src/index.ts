import type {
  AppConfig,
  Article,
  ArticleCard,
  AuthResponse,
  BreakingLine,
  CreatePublicReportBody,
  Horoscope,
  LoginBody,
  Problem,
  PublicReport,
  RegisterBody,
  ShortNewsItem,
} from '@newsodaya/types'

/**
 * Typed client for the Newsodaya API.
 *
 * The web app talks to the API server-side and has its own thin wrapper with
 * Next cache tags. This package exists for the clients that cannot use that:
 * the Expo app (Phase 3), and any script or job that needs the same contract.
 *
 * It carries no framework dependency on purpose -- just fetch and the shared
 * zod-derived types, so React Native and Node both consume it unchanged.
 */

export interface Envelope<T> {
  data: T
  meta?: { nextCursor: string | null; count?: number }
}

export class NewsodayaApiError extends Error {
  constructor(
    readonly status: number,
    readonly problem: Partial<Problem>,
  ) {
    super(problem.detail ?? problem.title ?? `HTTP ${status}`)
    this.name = 'NewsodayaApiError'
  }
}

export interface ClientOptions {
  baseUrl: string
  /** 'app' makes the API return the refresh token in the body rather than a cookie. */
  client?: 'web' | 'app'
  /** Called before each request; return the current access token, if any. */
  getAccessToken?: () => string | null | undefined | Promise<string | null | undefined>
  /**
   * Called once on a 401 so the caller can rotate and retry.
   * Return the new access token, or null to give up.
   */
  onUnauthorized?: () => Promise<string | null>
  fetchImpl?: typeof fetch
}

const qs = (params: Record<string, string | number | boolean | undefined>) => {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') sp.set(k, String(v))
  }
  const s = sp.toString()
  return s ? `?${s}` : ''
}

export function createClient(opts: ClientOptions) {
  const doFetch = opts.fetchImpl ?? fetch
  const base = opts.baseUrl.replace(/\/$/, '')

  async function request<T>(
    path: string,
    init: RequestInit = {},
    retrying = false,
  ): Promise<Envelope<T>> {
    const token = await opts.getAccessToken?.()

    const res = await doFetch(`${base}${path}`, {
      ...init,
      headers: {
        accept: 'application/json',
        'x-client': opts.client ?? 'app',
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    })

    if (res.status === 401 && !retrying && opts.onUnauthorized) {
      // One rotation attempt, never a loop: if the refresh itself 401s the
      // session is genuinely gone and retrying would spin.
      const refreshed = await opts.onUnauthorized()
      if (refreshed) return request<T>(path, init, true)
    }

    if (!res.ok) {
      let problem: Partial<Problem> = { title: res.statusText, status: res.status }
      try {
        problem = (await res.json()) as Problem
      } catch {
        /* non-JSON error body */
      }
      throw new NewsodayaApiError(res.status, problem)
    }

    if (res.status === 204 || res.status === 304) return { data: undefined as T }
    return (await res.json()) as Envelope<T>
  }

  const post = <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined })

  return {
    request,

    // ---------------------------------------------------------------- config
    getConfig: () => request<AppConfig>('/config').then((r) => r.data),

    // ------------------------------------------------------------------ feed
    getBreaking: (lang = 'hi') =>
      request<BreakingLine[]>(`/breaking${qs({ lang })}`).then((r) => r.data),

    getHomeFeed: (params: { lang?: string; city?: string; cursor?: string; limit?: number } = {}) =>
      request<ArticleCard[]>(`/feed/home${qs(params)}`),

    getSectionFeed: (
      slug: string,
      params: { lang?: string; city?: string; cursor?: string; limit?: number } = {},
    ) => request<ArticleCard[]>(`/feed/section/${slug}${qs(params)}`),

    getCityFeed: (slug: string, params: { lang?: string; cursor?: string; limit?: number } = {}) =>
      request<ArticleCard[]>(`/feed/city/${slug}${qs(params)}`),

    // -------------------------------------------------------------- articles
    getArticle: (idOrSlug: string | number, lang = 'hi') =>
      request<Article>(`/articles/${idOrSlug}${qs({ lang })}`).then((r) => r.data),

    getRelated: (id: string | number) =>
      request<ArticleCard[]>(`/articles/${id}/related`).then((r) => r.data),

    // ------------------------------------------------------------ short news
    getShortNews: (
      params: { lang?: string; date?: string; city?: string; cursor?: string; limit?: number } = {},
    ) => request<ShortNewsItem[]>(`/short-news${qs(params)}`),

    // -------------------------------------------------------------- verticals
    getHoroscope: (sign: string, lang = 'hi') =>
      request<Horoscope>(`/horoscope/${sign}${qs({ lang })}`).then((r) => r.data),

    getPublicReports: (params: { city?: string; category?: string; cursor?: string } = {}) =>
      request<PublicReport[]>(`/public-reports${qs(params)}`),

    createPublicReport: (body: CreatePublicReportBody) =>
      post<{ id: number; status: string; message: string }>('/public-reports', body).then(
        (r) => r.data,
      ),

    metoo: (id: string | number) =>
      post<{ metooCount: number; hasMetoo: boolean }>(`/public-reports/${id}/metoo`).then(
        (r) => r.data,
      ),

    // ------------------------------------------------------------------ auth
    register: (body: RegisterBody) => post<AuthResponse>('/auth/register', body).then((r) => r.data),
    login: (body: LoginBody) => post<AuthResponse>('/auth/login', body).then((r) => r.data),
    refresh: (refreshToken: string) =>
      post<AuthResponse>('/auth/refresh', { refreshToken }).then((r) => r.data),
    logout: (refreshToken: string) => post<{ ok: boolean }>('/auth/logout', { refreshToken }),

    // -------------------------------------------------------------------- me
    getMe: () => request<AuthResponse['user']>('/me').then((r) => r.data),
    deleteMe: () => request<{ ok: boolean }>('/me', { method: 'DELETE' }).then((r) => r.data),
    getBookmarks: () => request<ArticleCard[]>('/me/bookmarks').then((r) => r.data),
    addBookmark: (articleId: string | number) => post(`/me/bookmarks/${articleId}`),
    removeBookmark: (articleId: string | number) =>
      request(`/me/bookmarks/${articleId}`, { method: 'DELETE' }),

    // ------------------------------------------------------------------- geo
    getStates: () => request<unknown[]>('/geo/states').then((r) => r.data),
    searchCities: (q: string) => request<unknown[]>(`/geo/cities/search${qs({ q })}`).then((r) => r.data),

    // ---------------------------------------------------------------- events
    /** Batched read/dwell events. Fire-and-forget; never block the UI on it. */
    sendEvents: (deviceId: string, events: unknown[]) => post('/events', { deviceId, events }),
  }
}

export type NewsodayaClient = ReturnType<typeof createClient>
