import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useSocket } from '../hooks/useSocket.js';
import * as collaborationService from '../services/collaboration.service.js';

const initials = (name = '') =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
const clockTime = (date) =>
  new Date(date).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export default function ProjectChat({ open, onClose, workspaceId, projectId }) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState('');
  const [typing, setTyping] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef(null);
  const typingTimer = useRef(null);
  const isTyping = useRef(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setMessages([]);
    try {
      setMessages(await collaborationService.listMessages(workspaceId, projectId));
      setError('');
    } catch (requestError) {
      setError(requestError.userMessage || 'Could not load project chat.');
    } finally {
      setLoading(false);
    }
  }, [workspaceId, projectId]);

  useEffect(() => {
    if (open) refresh();
  }, [open, refresh]);

  useEffect(() => {
    if (!socket || !open) return undefined;
    const onMessage = (message) => {
      if (String(message.project) !== String(projectId)) return;
      setMessages((items) =>
        items.some((item) => item._id === message._id) ? items : [...items, message],
      );
    };
    const onTypingStart = (event) => {
      if (String(event.projectId) !== String(projectId) || event.user?.id === user?._id)
        return;
      setTyping((items) =>
        items.some((item) => item.id === event.user.id) ? items : [...items, event.user],
      );
    };
    const onTypingStop = (event) => {
      if (String(event.projectId) === String(projectId))
        setTyping((items) =>
          items.filter((item) => item.id !== event.userId && item.id !== event.user?.id),
        );
    };
    socket.on('chat:message', onMessage);
    socket.on('typing:start', onTypingStart);
    socket.on('typing:stop', onTypingStop);
    return () => {
      socket.off('chat:message', onMessage);
      socket.off('typing:start', onTypingStart);
      socket.off('typing:stop', onTypingStop);
    };
  }, [socket, open, projectId, user?._id]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, typing]);

  useEffect(() => () => clearTimeout(typingTimer.current), []);

  const stopTyping = () => {
    clearTimeout(typingTimer.current);
    if (isTyping.current) socket?.emit('typing:stop', { projectId });
    isTyping.current = false;
  };

  const changeContent = (value) => {
    setContent(value);
    if (!socket) return;
    if (value.trim() && !isTyping.current) {
      socket.emit('typing:start', { projectId });
      isTyping.current = true;
    }
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(stopTyping, 1200);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!content.trim()) return;
    setSending(true);
    setError('');
    stopTyping();
    try {
      const message = await collaborationService.createMessage(
        workspaceId,
        projectId,
        content.trim(),
      );
      setMessages((items) =>
        items.some((item) => item._id === message._id) ? items : [...items, message],
      );
      setContent('');
    } catch (requestError) {
      setError(requestError.userMessage || 'Could not send your message.');
    } finally {
      setSending(false);
    }
  };

  if (!open) return null;
  return (
    <aside
      className="card flex h-[min(34rem,70vh)] min-h-80 w-full flex-col overflow-hidden xl:sticky xl:top-20 xl:w-[340px]"
      aria-label="Project chat"
    >
      <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <MessageCircle className="h-4 w-4 text-brand-600" /> Team chat
          </h2>
          <p className="mt-0.5 text-[10px] text-slate-500">Project conversation</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="icon-button"
          aria-label="Close chat"
        >
          <X className="h-4 w-4" />
        </button>
      </header>
      <div
        ref={listRef}
        className="flex-1 space-y-3 overflow-y-auto p-4"
        aria-live="polite"
      >
        {loading ? (
          <p className="py-6 text-center text-xs text-slate-500">Loading messages...</p>
        ) : messages.length ? (
          messages.map((message) => (
            <article key={message._id} className="flex gap-2">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold ${String(message.sender?._id) === String(user?._id) ? 'bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800'}`}
              >
                {initials(message.sender?.name)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-1">
                  <span className="truncate text-xs font-semibold">
                    {message.sender?.name || 'Teammate'}
                  </span>
                  <time
                    className="shrink-0 text-[9px] text-slate-400"
                    dateTime={message.createdAt}
                  >
                    {clockTime(message.createdAt)}
                  </time>
                </div>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-xs leading-5 text-slate-600 dark:text-slate-300">
                  {message.content}
                </p>
              </div>
            </article>
          ))
        ) : (
          <p className="py-8 text-center text-xs text-slate-500">
            No messages yet. Say hello to your team.
          </p>
        )}
        {!!typing.length && (
          <p className="text-[10px] italic text-slate-500">
            {typing.map((item) => item.name).join(', ')}{' '}
            {typing.length === 1 ? 'is' : 'are'} typing...
          </p>
        )}
      </div>
      {error && (
        <p className="px-4 pb-2 text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
      <form
        onSubmit={submit}
        className="flex items-end gap-2 border-t border-slate-200 p-3 dark:border-slate-800"
      >
        <label htmlFor="project-chat-message" className="sr-only">
          Message your team
        </label>
        <textarea
          id="project-chat-message"
          value={content}
          onChange={(event) => changeContent(event.target.value)}
          onBlur={stopTyping}
          maxLength={2000}
          rows={2}
          placeholder="Message the team..."
          className="input min-h-12 resize-none text-xs"
        />
        <button
          type="submit"
          className="btn-primary !px-3 !py-2"
          disabled={sending || !content.trim()}
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </aside>
  );
}
