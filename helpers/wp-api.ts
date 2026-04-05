/**
 * WordPress REST API helpers for seeding and cleaning test data.
 *
 * Uses /wp-json/ (pretty permalinks) with a ?rest_route= fallback
 * in case pretty permalinks are not yet flushed on the first run.
 */
import { APIRequestContext } from '@playwright/test';

const BASE_URL = process.env.WP_BASE_URL      || 'http://localhost:8888';
const WP_USER  = process.env.WP_ADMIN_USER     || 'admin';
const WP_PASS  = process.env.WP_ADMIN_PASSWORD || 'password';

export function basicAuth(): string {
  return 'Basic ' + Buffer.from(`${WP_USER}:${WP_PASS}`).toString('base64');
}

const HEADERS = () => ({
  Authorization:  basicAuth(),
  'Content-Type': 'application/json',
});

/**
 * POST to a WP REST endpoint. Falls back to ?rest_route= if /wp-json/ returns 404.
 */
async function wpPost(request: APIRequestContext, route: string, data: object) {
  let res = await request.post(`${BASE_URL}/wp-json${route}`, {
    headers: HEADERS(), data,
  });

  if (res.status() === 404) {
    res = await request.post(`${BASE_URL}/?rest_route=${encodeURIComponent(route)}`, {
      headers: HEADERS(), data,
    });
  }

  if (!res.ok()) {
    throw new Error(`WP REST POST ${route} failed: ${res.status()} ${await res.text()}`);
  }
  return res.json();
}

async function wpGet(request: APIRequestContext, route: string) {
  let res = await request.get(`${BASE_URL}/wp-json${route}`, {
    headers: HEADERS(),
  });

  if (res.status() === 404) {
    res = await request.get(`${BASE_URL}/?rest_route=${encodeURIComponent(route)}`, {
      headers: HEADERS(),
    });
  }

  if (!res.ok()) {
    throw new Error(`WP REST GET ${route} failed: ${res.status()} ${await res.text()}`);
  }
  return res.json();
}

async function wpDelete(request: APIRequestContext, route: string) {
  let res = await request.delete(`${BASE_URL}/wp-json${route}`, {
    headers: HEADERS(),
  });

  if (res.status() === 404) {
    res = await request.delete(`${BASE_URL}/?rest_route=${encodeURIComponent(route)}`, {
      headers: HEADERS(),
    });
  }
}

// ---------------------------------------------------------------------------
// Public helpers
// ---------------------------------------------------------------------------

export async function createScheduledPost(
  request: APIRequestContext,
  title: string,
  daysAhead = 3
): Promise<{ id: number; date: string }> {
  const future = new Date();
  future.setDate(future.getDate() + daysAhead);
  const date = future.toISOString().slice(0, 19); // "YYYY-MM-DDTHH:MM:SS"

  const body = await wpPost(request, '/wp/v2/posts', {
    title, status: 'future', date,
  });

  return { id: body.id, date };
}

export async function deletePost(request: APIRequestContext, id: number): Promise<void> {
  await wpDelete(request, `/wp/v2/posts/${id}?force=true`);
}

export async function getPostDate(request: APIRequestContext, id: number): Promise<string> {
  const body = await wpGet(request, `/wp/v2/posts/${id}`);
  return body.date as string;
}
