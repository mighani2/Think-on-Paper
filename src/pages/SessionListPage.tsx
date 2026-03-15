import React, { useState, useEffect } from 'react';
import { PlusIcon, TrashIcon, Loader2Icon, LogOutIcon, CreditCardIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import * as api from '../lib/api';

interface SessionListPageProps {
  onOpenSession: (id: string) => void;
  onBackToHome: () => void;
}

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function SessionListPage({ onOpenSession, onBackToHome }: SessionListPageProps) {
  const { user, logout } = useAuth();
  const [sessions, setSessions] = useState<api.SessionMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [tier, setTier] = useState<string | null>(null);

  useEffect(() => {
    api.listSessions()
      .then(({ sessions }) => setSessions(sessions))
      .catch(console.error)
      .finally(() => setLoading(false));

    api.getUsage()
      .then((data) => setTier(data.tier))
      .catch(console.error);
  }, []);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const { session } = await api.createSession();
      onOpenSession(session.id);
    } catch (err) {
      console.error('Create session error:', err);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm('Delete this session? This cannot be undone.')) return;
    try {
      await api.deleteSession(id);
      setSessions((s) => s.filter((sess) => sess.id !== id));
    } catch (err) {
      console.error('Delete session error:', err);
    }
  };

  const handleLogout = () => {
    logout();
    onBackToHome();
  };

  const handleManageSubscription = async () => {
    try {
      const { url } = await api.createPortalSession();
      window.location.href = url;
    } catch (err) {
      console.error('Portal error:', err);
    }
  };

  const themeBadgeColor: Record<string, string> = {
    neuron: 'bg-purple-100 text-purple-700',
    clean: 'bg-blue-100 text-blue-700',
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-sm border-b border-border px-6 py-3 flex items-center justify-between">
        <div className="font-semibold tracking-tight text-lg">Think on Paper</div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">{user?.name || user?.email}</span>
          {tier === 'pro' && (
            <button
              onClick={handleManageSubscription}
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <CreditCardIcon className="w-4 h-4" />
              Manage Subscription
            </button>
          )}
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <LogOutIcon className="w-4 h-4" />
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold tracking-tight">Your Sessions</h1>
          <button
            onClick={handleCreate}
            disabled={creating}
            className="inline-flex items-center gap-2 rounded-md bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {creating ? <Loader2Icon className="w-4 h-4 animate-spin" /> : <PlusIcon className="w-4 h-4" />}
            New Session
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2Icon className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground mb-4">No sessions yet. Create your first one!</p>
            <button
              onClick={handleCreate}
              disabled={creating}
              className="inline-flex items-center gap-2 rounded-md bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              <PlusIcon className="w-4 h-4" />
              New Session
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sessions.map((session) => (
              <div
                key={session.id}
                onClick={() => onOpenSession(session.id)}
                className="group relative rounded-lg border border-border bg-card p-5 cursor-pointer hover:border-primary/50 hover:shadow-sm transition-all"
              >
                <h3 className="font-medium truncate pr-8">{session.title}</h3>
                <div className="flex items-center gap-2 mt-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${themeBadgeColor[session.theme] || 'bg-gray-100 text-gray-700'}`}>
                    {session.theme}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {timeAgo(session.updatedAt)}
                  </span>
                </div>
                <button
                  onClick={(e) => handleDelete(e, session.id)}
                  className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 p-1.5 rounded-md text-muted-foreground hover:text-red-500 hover:bg-red-50 transition-all"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
