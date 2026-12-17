import { useState } from 'react';
import { Check, MailOpen, Trash2 } from 'lucide-react';
import type { ContactMessageItem } from '../../types/portfolio.ts';
import { useToast } from '../../context/ToastContext.tsx';
import { apiFetch } from '../../lib/apiClient.ts';

interface AdminMessagesPanelProps {
  messages: ContactMessageItem[];
  authHeaders: () => Record<string, string>;
  onRefresh: () => Promise<void>;
}

export function AdminMessagesPanel({
  messages,
  authHeaders,
  onRefresh,
}: AdminMessagesPanelProps) {
  const { showToast } = useToast();
  const [selectedId, setSelectedId] = useState<number | null>(messages[0]?.id ?? null);

  const selected = messages.find((m) => m.id === selectedId) ?? messages[0] ?? null;

  const toggleRead = async (msg: ContactMessageItem) => {
    try {
      const res = await apiFetch(`/api/admin/messages/${msg.id}`, {
        method: 'PATCH',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ isRead: !msg.isRead }),
      });
      if (!res.ok) {
        showToast('Failed to update message status.', 'error');
        return;
      }
      await onRefresh();
    } catch {
      showToast('Network error updating message.', 'error');
    }
  };

  const deleteMessage = async (msg: ContactMessageItem) => {
    try {
      const res = await apiFetch(`/api/admin/messages/${msg.id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (!res.ok) {
        showToast('Failed to delete message.', 'error');
        return;
      }
      showToast('Message deleted.', 'success');
      if (selectedId === msg.id) setSelectedId(null);
      await onRefresh();
    } catch {
      showToast('Network error deleting message.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#1C1624] dark:text-[#F5F1F7]">
          Message Inbox
        </h2>
        <p className="mt-1 text-xs text-[#5E5468] dark:text-[#A99EB8]">
          Contact form submissions persisted in PostgreSQL.
        </p>
      </div>

      {messages.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#DFD3D9] bg-white p-10 text-center dark:border-[#32293E] dark:bg-[#1B1623]">
          <p className="text-sm text-[#5E5468] dark:text-[#B3A8C0]">
            No contact messages received yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="divide-y divide-[#EFE7EA] overflow-hidden rounded-xl border border-[#EAE0E4] bg-white lg:col-span-5 dark:divide-[#2C2436] dark:border-[#2C2436] dark:bg-[#1B1623]">
            {messages.map((msg) => {
              const isSelected = selected?.id === msg.id;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => setSelectedId(msg.id)}
                  className={`flex w-full flex-col items-start gap-1 p-4 text-left transition-colors ${
                    isSelected
                      ? 'bg-[#F3EAF5] dark:bg-[#271E34]'
                      : 'hover:bg-[#FAF5F8] dark:hover:bg-[#211B2B]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#1C1624] dark:text-[#F5F1F7]">
                      {msg.name}
                    </span>
                    <span className="font-mono text-[11px] text-[#6D4C7D] dark:text-[#C49BD4]">
                      {msg.isRead ? 'Read' : 'Unread'}
                    </span>
                  </div>
                  <span className="line-clamp-1 text-xs font-medium text-[#3F354B] dark:text-[#D3CADF]">
                    {msg.subject}
                  </span>
                  <span className="font-mono text-[11px] text-[#7A6E86] tabular-nums">
                    {new Date(msg.createdAt).toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-[#EAE0E4] bg-white p-6 lg:col-span-7 dark:border-[#2C2436] dark:bg-[#1B1623]">
            {selected && (
              <div>
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFE7EA] pb-4 dark:border-[#2C2436]">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#1C1624] dark:text-[#F5F1F7]">
                      {selected.subject}
                    </h3>
                    <p className="mt-1 text-xs text-[#5E5468] dark:text-[#B3A8C0]">
                      From <span className="font-semibold">{selected.name}</span> ({selected.email}) ·{' '}
                      <span className="font-mono tabular-nums">
                        {new Date(selected.createdAt).toLocaleString()}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleRead(selected)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#DED2D8] px-3 py-1.5 text-xs font-semibold hover:bg-[#F5EEF3] dark:border-[#32293E] dark:hover:bg-[#251E30]"
                    >
                      {selected.isRead ? (
                        <>
                          <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          Mark Unread
                        </>
                      ) : (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Mark Read
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMessage(selected)}
                      aria-label={`Delete message from ${selected.name}`}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#E6B8C3] px-3 py-1.5 text-xs font-semibold text-[#84203B] hover:bg-[#FFF5F7] dark:border-[#6B2D3E] dark:text-[#F8C8D4]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </div>

                <div className="mt-5 whitespace-pre-wrap text-sm leading-relaxed text-[#2A2233] dark:text-[#E5DDF0]">
                  {selected.message}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
