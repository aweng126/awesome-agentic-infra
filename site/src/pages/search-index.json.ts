import type { APIRoute } from 'astro';
import { getSearchIndex } from '../lib/search-index';

export const GET: APIRoute = async () => new Response(JSON.stringify(await getSearchIndex()), {
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
});
