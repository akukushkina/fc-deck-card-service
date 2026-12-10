import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ApiError, register } from '../api/client';
import { useAuth } from '../auth/AuthContext';

type Mode = 'signin' | 'register';

// Signs in (POST /api/v1/auth/login) or creates an account (POST /api/v1/auth/register) through the api-gateway.
// A new account is signed in straight away.
export default function LoginPage() {
  const { userId, login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('signin');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (userId) {
    return <Navigate to="/" replace />;
  }

  const registering = mode === 'register';

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
  };

  // Same limits as user-service, so most mistakes are shown before the request.
  const validate = (): string | null => {
    if (registering) {
      const name = username.trim();
      if (name.length < 3 || name.length > 50) {
        return 'Username must be between 3 and 50 characters.';
      }
      if (password.length < 8) {
        return 'Password must be at least 8 characters long.';
      }
    }
    return null;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (registering) {
        await register(username.trim(), email.trim(), password);
      }
      await login(email.trim(), password);
      navigate('/');
    } catch (err) {
      setError(messageFor(err, registering));
    } finally {
      setBusy(false);
    }
  };

  const incomplete = email.trim() === '' || password === '' || (registering && username.trim() === '');

  return (
    <div className="login-wrap">
      <form className="card-panel form" onSubmit={handleSubmit}>
        <h1>Flashcards</h1>
        <div className="notice">
          {registering ? 'Create a Flashcards account. Each account sees only its own decks.' : 'Sign in with your Flashcards account. Each account sees only its own decks.'}
        </div>
        {error && <div className="notice" role="alert">{error}</div>}
        {registering && (
          <label>
            Username
            <input value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus autoComplete="nickname" />
          </label>
        )}
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus={!registering} autoComplete="username" />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={registering ? 8 : undefined}
            autoComplete={registering ? 'new-password' : 'current-password'}
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={busy || incomplete}>
          {busy ? (registering ? 'Creating account…' : 'Signing in…') : registering ? 'Create account' : 'Sign in'}
        </button>
        <p className="login-switch">
          {registering ? (
            <>Already have an account? <button type="button" className="link-button" onClick={() => switchMode('signin')}>Sign in</button></>
          ) : (
            <>No account yet? <button type="button" className="link-button" onClick={() => switchMode('register')}>Create one</button></>
          )}
        </p>
      </form>
    </div>
  );
}

function messageFor(err: unknown, registering: boolean): string {
  if (err instanceof ApiError) {
    if (registering && err.status === 409) {
      return 'That username or email is already registered.';
    }
    if (err.status === 401) {
      return 'Wrong email or password.';
    }
  }
  return (err as Error).message;
}
