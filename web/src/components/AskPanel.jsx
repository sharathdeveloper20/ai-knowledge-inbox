import { useState } from 'react';
import { api } from '../api.js';
import { hostname } from '../format.js';
import { AlertIcon, LinkIcon, NoteIcon, SearchIcon, SparkIcon } from './Icons.jsx';

/** Turns "[1]" markers in the answer into chips that jump to the matching source card. */
function AnswerText({ text }) {
  return text.split(/(\[\d+\])/g).map((part, i) => {
    const ref = part.match(/^\[(\d+)\]$/)?.[1];
    return ref ? <a key={i} className="cite" href={`#source-${ref}`}>{ref}</a> : part;
  });
}

export function AskPanel({ hasItems }) {
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState(null);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setAsking(true);
    setError(null);
    try {
      setResult({ question, ...(await api.query(question)) });
    } catch (err) {
      setError(err.message);
    } finally {
      setAsking(false);
    }
  }

  return (
    <section className="card ask-card">
      <div className="card-head">
        <h2>Ask your inbox</h2>
      </div>

      <form onSubmit={handleSubmit} className="ask-bar">
        <SearchIcon size={18} />
        <input
          aria-label="Question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={hasItems ? 'What did I save about…?' : 'Save something first, then ask about it'}
          required
        />
        <button className="btn-primary" type="submit" disabled={asking || !question.trim()}>
          {asking && <span className="spinner" aria-hidden="true" />}
          {asking ? 'Thinking…' : 'Ask'}
        </button>
      </form>

      {error && <p className="error" role="alert"><AlertIcon size={14} /> {error}</p>}

      {asking && (
        <div className="answer-loading" aria-label="Generating answer">
          <div className="skeleton line" /><div className="skeleton line" /><div className="skeleton line short" />
        </div>
      )}

      {!asking && !result && !error && (
        <div className="placeholder">
          <SparkIcon size={28} />
          <p>Answers are generated only from your saved content, with every claim linked to its source.</p>
        </div>
      )}

      {!asking && result && (
        <div className="result" aria-live="polite">
          <p className="asked">{result.question}</p>
          <div className="answer">
            <span className="answer-label"><SparkIcon size={14} /> Answer</span>
            <p><AnswerText text={result.answer} /></p>
          </div>

          {result.sources.length > 0 && (
            <>
              <h3>Sources <span className="count">{result.sources.length}</span></h3>
              <ol className="sources">
                {result.sources.map((s) => (
                  <li key={s.ref} id={`source-${s.ref}`} className="source">
                    <div className="source-head">
                      <span className="cite static">{s.ref}</span>
                      {s.sourceType === 'url' ? <LinkIcon size={14} /> : <NoteIcon size={14} />}
                      {s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> : <span>{s.title}</span>}
                      {s.url && <span className="muted">{hostname(s.url)}</span>}
                      <span className="score" title="Cosine similarity to your question">
                        <span className="score-bar"><span style={{ width: `${Math.max(0, s.score) * 100}%` }} /></span>
                        {s.score.toFixed(2)}
                      </span>
                    </div>
                    <blockquote>{s.snippet}</blockquote>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      )}
    </section>
  );
}
