import React, { useEffect, useRef, useState } from 'react';
import { LogIn, Send, Trash2 } from 'lucide-react';
import { useClub } from '../context/ClubContext';

export const DiscordSection: React.FC = () => {
  const { db, session, sendChatMessage, deleteChatMessage, setLoginModalOpen } = useClub();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const messages = db?.chat || [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session.authenticated) {
      setLoginModalOpen(true);
      return;
    }
    if (!text.trim()) return;

    setErr(null);
    setSending(true);
    try {
      await sendChatMessage({
        senderName: session.displayName || 'Member',
        text: text.trim(),
      });
      setText('');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          DRAGONS 🍁 DISCORD
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Open community chat channel where players, supporters, and visitors can message in real time.
        </p>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col h-[560px]">
        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-[var(--text-muted)]">
              No messages yet. Start the conversation below.
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className="flex items-start justify-between gap-4 p-3.5 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)]"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-[var(--text-primary)]">
                      {msg.senderName}
                    </span>
                    {msg.isAdmin && (
                      <span className="font-semibold text-[var(--accent)]">
                        · Club Admin
                      </span>
                    )}
                    <span className="text-[var(--text-muted)]">
                      · {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--text-primary)] whitespace-pre-wrap break-words leading-relaxed">
                    {msg.text}
                  </p>
                </div>

                {session.isAdmin && (
                  <button
                    type="button"
                    onClick={() => deleteChatMessage(msg.id)}
                    aria-label="Delete message"
                    className="p-1.5 rounded text-[var(--text-muted)] hover:text-red-400 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))
          )}
          <div ref={endRef} />
        </div>

        {/* Input Composer */}
        <form
          onSubmit={handleSend}
          className="border-t border-[var(--border-subtle)] p-4 bg-[var(--bg-surface-2)]/60 space-y-2.5 rounded-b-2xl"
        >
          {err && <p className="text-xs text-red-400">{err}</p>}
          {session.authenticated ? (
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={text}
                maxLength={600}
                onChange={(e) => setText(e.target.value)}
                placeholder={`Message DRAGONS 🍁 DISCORD as ${session.displayName}...`}
                className="flex-1 px-3.5 py-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-[var(--text-muted)]">
                Sign in with Google to post messages in DRAGONS 🍁 DISCORD.
              </span>
              <button
                type="button"
                onClick={() => setLoginModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In with Google</span>
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
