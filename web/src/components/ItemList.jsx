import { hostname, timeAgo } from '../format.js';
import { AlertIcon, LinkIcon, NoteIcon } from './Icons.jsx';

export function ItemList({ items, loading, error }) {
  return (
    <section className="card list-card" aria-busy={loading}>
      <div className="card-head">
        <h2>Saved items</h2>
        <span className="count">{items.length}</span>
      </div>

      {error && <p className="error" role="alert"><AlertIcon size={14} /> Could not load items: {error}</p>}
      {loading && <div className="skeleton-list">{[0, 1, 2].map((i) => <div key={i} className="skeleton" />)}</div>}
      {!loading && !error && items.length === 0 && (
        <p className="empty">Your inbox is empty. Save a note or a link to start building your knowledge base.</p>
      )}

      <ul className="items">
        {items.map((item) => (
          <li key={item.id} className="item">
            <span className={`type-icon ${item.sourceType}`}>
              {item.sourceType === 'url' ? <LinkIcon size={15} /> : <NoteIcon size={15} />}
            </span>
            <div className="item-body">
              {item.url ? (
                <a className="item-title" href={item.url} target="_blank" rel="noreferrer">{item.title}</a>
              ) : (
                <span className="item-title">{item.title}</span>
              )}
              <p className="item-preview">{item.preview}</p>
              <div className="meta">
                {item.url && <span>{hostname(item.url)}</span>}
                <time dateTime={item.createdAt} title={new Date(item.createdAt).toLocaleString()}>{timeAgo(item.createdAt)}</time>
                <span>{item.chunkCount} chunk{item.chunkCount === 1 ? '' : 's'}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
