const V1 = '/api/v1';

async function parse(response) {
  const text = await response.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = null; }
  if (!response.ok) {
    const message = (body && (body.message || body.error)) || text || `HTTP ${response.status}`;
    throw new Error(String(message).slice(0, 500));
  }
  return body;
}

export async function v1(path, options = {}) {
  const { method = 'GET', body, signal, timeout = 30000 } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  if (signal) signal.addEventListener('abort', () => controller.abort(), { once: true });
  try {
    const response = await fetch(V1 + path, {
      method,
      headers: body == null ? undefined : { 'Content-Type': 'application/json' },
      body: body == null ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await parse(response);
    if (data && Object.prototype.hasOwnProperty.call(data, 'code')) {
      if (data.code !== 0) throw new Error(data.message || '请求失败');
      return data.data;
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export async function docs(path, options = {}) {
  const { method = 'GET', body, signal, timeout = 120000 } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  if (signal) signal.addEventListener('abort', () => controller.abort(), { once: true });
  try {
    const response = await fetch('/api' + path, {
      method,
      headers: body == null ? undefined : { 'Content-Type': 'application/json' },
      body: body == null ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await parse(response);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export function qs(params) {
  const q = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') q.set(key, String(value));
  });
  return q.toString();
}

export function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
}

export function errorText(error) {
  if (!error) return '未知错误';
  if (String(error.name) === 'AbortError') return '请求超时';
  return error.message || String(error);
}
