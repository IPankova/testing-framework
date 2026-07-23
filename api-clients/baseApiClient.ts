import { APIRequestContext, APIResponse, request } from '@playwright/test';

export abstract class BaseApiClient {
  protected ctx: APIRequestContext;
  private ownsContext: boolean;
  private ready: Promise<void>;

  constructor(baseURL: string, context?: APIRequestContext) {
    this.ownsContext = !context;
    if (context) {
      this.ctx = context;
      this.ready = Promise.resolve();
    } else {
      this.ctx = null!;
      this.ready = request.newContext({ baseURL }).then(c => { this.ctx = c; });
    }
  }

  async dispose(): Promise<void> {
    if (this.ownsContext) {
      await this.ready;
      await this.ctx.dispose();
    }
  }

  protected async get<T>(path: string, options?: Parameters<APIRequestContext['get']>[1]): Promise<T> {
    await this.ready;
    const res = await this.ctx.get(path, options);
    return this.parseOrThrow<T>(res);
  }

  protected async post<T>(path: string, data?: unknown): Promise<T> {
    await this.ready;
    const res = await this.ctx.post(path, { data });
    return this.parseOrThrow<T>(res);
  }

  protected async put<T>(path: string, data?: unknown): Promise<T> {
    await this.ready;
    const res = await this.ctx.put(path, { data });
    return this.parseOrThrow<T>(res);
  }

  protected async del<T = void>(path: string): Promise<T> {
    await this.ready;
    const res = await this.ctx.delete(path);
    return this.parseOrThrow<T>(res);
  }

  protected async rawPost(path: string, data?: unknown, options?: Parameters<APIRequestContext['post']>[1]): Promise<APIResponse> {
    await this.ready;
    return this.ctx.post(path, { data, ...options });
  }

  private async parseOrThrow<T>(response: APIResponse): Promise<T> {
    if (!response.ok()) {
      throw new Error(`[API] ${response.status()} ${response.statusText()} — ${response.url()}`);
    }
    const text = await response.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }
}
