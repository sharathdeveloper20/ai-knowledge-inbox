async function request(path, options) {
  const res = await fetch(`/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json' },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error?.message ?? `Request failed (HTTP ${res.status})`);
  return data;
}

export const api = {
  listItems: () => request('/items').then((d) => d.items),
  ingest: (type, content) => request('/ingest', { method: 'POST', body: JSON.stringify({ type, content }) }).then((d) => d.item),
  query: (question) => request('/query', { method: 'POST', body: JSON.stringify({ question }) }),
};
