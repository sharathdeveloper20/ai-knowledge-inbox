import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import { AddItemForm } from './components/AddItemForm.jsx';
import { AskPanel } from './components/AskPanel.jsx';
import { InboxIcon } from './components/Icons.jsx';
import { ItemList } from './components/ItemList.jsx';

export function App() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    api
      .listItems()
      .then(setItems, (err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleAdded = useCallback((item) => setItems((prev) => [item, ...prev]), []);

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark"><InboxIcon size={18} /></span>
          <div>
            <h1>Knowledge Inbox</h1>
            <p>Save notes and links. Ask questions. Get cited answers.</p>
          </div>
        </div>
        <span className="pill">{items.length} item{items.length === 1 ? '' : 's'} indexed</span>
      </header>

      <main className="layout">
        <aside className="sidebar">
          <AddItemForm onAdded={handleAdded} />
          <ItemList items={items} loading={loading} error={loadError} />
        </aside>
        <AskPanel hasItems={items.length > 0} />
      </main>
    </>
  );
}
