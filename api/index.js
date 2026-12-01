import app from '../backend/src/app.js';

/**
 * The fallback rewrite stores the original API path in ?path=...; restore it
 * before handing the request to the Express app.
 */
export default function apiHandler(req, res) {
  const requestUrl = new URL(req.url || '/', 'http://localhost');
  const apiPath = requestUrl.searchParams.get('path') || '';
  const normalizedPath = apiPath.split('/').filter(Boolean).join('/');

  if (!normalizedPath) {
    return res.status(404).json({ error: 'Route not found.' });
  }

  requestUrl.searchParams.delete('path');
  const query = requestUrl.searchParams.toString();
  req.url = `/api/${normalizedPath}${query ? `?${query}` : ''}`;
  return app(req, res);
}
