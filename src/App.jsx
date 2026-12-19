import { useCallback, useEffect, useState } from 'react';
import { request } from './api.js';

const SESSION_KEY = 'daybook-session';

function readSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  } catch {
    return null;
  }
}

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const session = await request(`/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      onAuthenticated(session);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-visual">
        <div className="brand brand-light"><span className="brand-mark">d</span> daybook</div>
        <div className="visual-copy">
          <span className="eyebrow">A LITTLE SPACE, JUST FOR YOU</span>
          <h1>Make room for<br />what matters.</h1>
          <p>Keep your thoughts close and your momentum going — one small step at a time.</p>
        </div>
        <div className="visual-note"><span className="note-spark">✳</span> Your personal space to think, make, and grow.</div>
        <div className="visual-orbit orbit-one" />
        <div className="visual-orbit orbit-two" />
      </section>
      <section className="auth-panel">
        <div className="brand brand-dark"><span className="brand-mark">d</span> daybook</div>
        <div className="auth-card">
          <span className="eyebrow">WELCOME {mode === 'login' ? 'BACK' : 'ABOARD'}</span>
          <h2>{mode === 'login' ? 'Sign in to your space' : 'Create your space'}</h2>
          <p className="subtle">A calm place to keep your progress and ideas.</p>
          <form onSubmit={handleSubmit}>
            <label htmlFor="email">Email address</label>
            <input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
            <label htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength="8" maxLength="72" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" />
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <span aria-hidden="true">→</span></button>
          </form>
          <p className="switch-mode">{mode === 'login' ? 'New around here?' : 'Already have an account?'}{' '}
            <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
              {mode === 'login' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
          <p className="security-note"><span aria-hidden="true">✦</span> Your workspace is private to your account.</p>
        </div>
        <span className="auth-footer">A simpler way to keep your day in view.</span>
      </section>
    </main>
  );
}

function Dashboard({ session, onSignOut }) {
  const [data, setData] = useState({ counter: 0, text: '' });
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyCounter, setBusyCounter] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    request('/state', { token: session.token })
      .then((state) => {
        if (active) {
          setData(state);
          setDraft(state.text);
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [session.token]);

  const changeCounter = useCallback(async (delta) => {
    if (busyCounter) return;
    setBusyCounter(true);
    setError('');
    try {
      const state = await request('/state/counter', {
        token: session.token,
        method: 'POST',
        body: JSON.stringify({ delta }),
      });
      setData(state);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyCounter(false);
    }
  }, [busyCounter, session.token]);

  async function saveText() {
    setSaving(true);
    setError('');
    try {
      const state = await request('/state/text', {
        token: session.token,
        method: 'PUT',
        body: JSON.stringify({ text: draft }),
      });
      setData(state);
      setDraft(state.text);
      setSaved(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  const firstName = session.user.email.split('@')[0];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand brand-dark" href="#" aria-label="Daybook home"><span className="brand-mark">d</span> daybook</a>
        <div className="sidebar-label">YOUR SPACE</div>
        <div className="nav-item active"><span className="nav-icon">⌂</span> Overview <span className="nav-dot" /></div>
        <div className="sidebar-bottom">
          <div className="sidebar-tip"><span className="tip-icon">✳</span><strong>Small steps add up.</strong><p>Keep showing up for yourself. You’re doing great.</p></div>
          <div className="profile">
            <div className="avatar">{firstName.slice(0, 1).toUpperCase()}</div>
            <div className="profile-meta"><strong>{firstName}</strong><span>Personal space</span></div>
            <button className="signout-button" onClick={onSignOut} title="Sign out" aria-label="Sign out">↗</button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar"><span>YOUR WORKSPACE <span className="crumb-slash">/</span> OVERVIEW</span><div className="today-pill"><span /> Your space, your pace</div></header>
        <section className="welcome">
          <div><span className="eyebrow">YOUR DAYBOOK</span><h1>A little progress, <em>every day.</em></h1><p>A place to keep track, clear your mind, and make it your own.</p></div>
          <div className="welcome-art" aria-hidden="true"><span className="art-sun" /><span className="art-leaf leaf-a" /><span className="art-leaf leaf-b" /><span className="art-stem" /></div>
        </section>
        {error && <div className="error-banner" role="alert">{error}</div>}
        <section className="workspace-grid" aria-label="Your tools">
          <article className="card counter-card">
            <div className="card-heading"><div className="card-icon counter-icon">↗</div><div><h2>Daily momentum</h2><p>Every little win counts.</p></div><span className="card-menu" aria-hidden="true">···</span></div>
            <div className="counter-content">
              <span className="counter-caption">YOUR COUNT</span>
              <div className="counter-value" aria-live="polite">{loading ? '—' : data.counter.toLocaleString()}</div>
              <div className="counter-controls">
                <button className="counter-button" onClick={() => changeCounter(-1)} disabled={loading || busyCounter || data.counter === 0} aria-label="Decrease count">−</button>
                <span>Keep your streak going</span>
                <button className="counter-button plus" onClick={() => changeCounter(1)} disabled={loading || busyCounter} aria-label="Increase count">+</button>
              </div>
            </div>
            <div className="card-foot"><span className="status-dot" /> Synced to your space</div>
          </article>

          <article className="card notes-card">
            <div className="card-heading"><div className="card-icon notes-icon">✎</div><div><h2>Thoughts & notes</h2><p>Write it down. Come back anytime.</p></div><span className="card-menu" aria-hidden="true">···</span></div>
            <label className="sr-only" htmlFor="note">Your note</label>
            <textarea id="note" maxLength="5000" value={draft} onChange={(event) => { setDraft(event.target.value); setSaved(false); }} placeholder="What’s on your mind today? Start writing here…" disabled={loading || saving} />
            <div className="notes-footer">
              <span className={saved ? 'save-state' : 'save-state unsaved'}>{saving ? 'Saving…' : saved ? '✓ All changes saved' : '● Unsaved changes'}</span>
              <span className="char-count">{draft.length} / 5000</span>
              <button className="save-button" onClick={saveText} disabled={loading || saving || saved}>{saving ? 'Saving…' : 'Save note'} <span aria-hidden="true">→</span></button>
            </div>
          </article>
        </section>
        <footer className="page-footer"><span>Made for your everyday moments.</span><span>DAYBOOK <span className="footer-spark">✳</span></span></footer>
      </main>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(readSession);

  const signOut = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
  }, []);

  useEffect(() => {
    window.addEventListener('session-expired', signOut);
    return () => window.removeEventListener('session-expired', signOut);
  }, [signOut]);

  function authenticate(nextSession) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
  }

  return session
    ? <Dashboard session={session} onSignOut={signOut} />
    : <AuthScreen onAuthenticated={authenticate} />;
}
