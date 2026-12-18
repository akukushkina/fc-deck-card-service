import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { forgetSession } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { clearStoredSessions } from '../session/sessionStore';
import DeleteAccountDialog from './DeleteAccountDialog';

export default function Layout() {
  const { userId, logout } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);

  if (!userId) {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = async () => {
    await logout();
    queryClient.clear(); // never show one user's cached data to the next user
    navigate('/login');
  };

  const handleDeleted = () => {
    clearStoredSessions(userId);
    forgetSession(); // the server has no account to sign out of any more
    queryClient.clear();
    navigate('/login');
  };

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">
          Flashcards
        </Link>
        <nav className="nav">
          <NavLink to="/" end className="nav-link">
            Decks
          </NavLink>
          <NavLink to="/progress" className="nav-link">
            Progress
          </NavLink>
        </nav>
        <div className="topbar-right">
          <span className="user-chip" title="Signed in as">
            {userId}
          </span>
          <button className="btn" onClick={handleLogout}>
            Sign out
          </button>
          <button className="btn btn-danger" onClick={() => setDeleting(true)}>
            Delete account
          </button>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
      {deleting && (
        <DeleteAccountDialog username={userId} onDeleted={handleDeleted} onClose={() => setDeleting(false)} />
      )}
    </>
  );
}
