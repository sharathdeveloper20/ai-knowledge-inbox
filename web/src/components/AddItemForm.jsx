import { useState } from 'react';
import { api } from '../api.js';
import { AlertIcon, LinkIcon, NoteIcon } from './Icons.jsx';

const TYPES = [
  { value: 'note', label: 'Note', Icon: NoteIcon },
  { value: 'url', label: 'URL', Icon: LinkIcon },
];

export function AddItemForm({ onAdded }) {
  const [type, setType] = useState('note');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      onAdded(await api.ingest(type, content));
      setContent('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <div className="card-head">
        <h2>Add to inbox</h2>
        <div className="segmented" role="radiogroup" aria-label="Item type">
          {TYPES.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={type === value}
              className={type === value ? 'active' : ''}
              onClick={() => { setType(value); setError(null); }}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
      </div>

      {type === 'note' ? (
        <textarea
          aria-label="Note text"
          rows={5}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Paste or write a note…"
          required
        />
      ) : (
        <input
          aria-label="URL"
          type="url"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="https://example.com/article"
          required
        />
      )}

      {error && <p className="error" role="alert"><AlertIcon size={14} /> {error}</p>}

      <div className="form-foot">
        <span className="hint">{type === 'note' ? `${content.length.toLocaleString()} / 20,000` : 'Page text is fetched and indexed server-side'}</span>
        <button className="btn-primary" type="submit" disabled={saving || !content.trim()}>
          {saving && <span className="spinner" aria-hidden="true" />}
          {saving ? (type === 'url' ? 'Fetching…' : 'Indexing…') : 'Save'}
        </button>
      </div>
    </form>
  );
}
