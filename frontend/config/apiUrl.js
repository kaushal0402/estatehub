export function productionApiUrl(value) {
  const message = 'Set VITE_API_URL to the public HTTPS backend URL ending in /api.';
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(message);
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash ||
      !['/', '/api', '/api/'].includes(url.pathname) ||
      /(^|\.)localhost\.?$|^127\.|^0\.0\.0\.0$|^\[::1\]$/.test(url.hostname)) {
    throw new Error(message);
  }
  return url.origin + '/api';
}
