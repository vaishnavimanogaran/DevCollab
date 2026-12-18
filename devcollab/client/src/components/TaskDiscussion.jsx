import { useCallback, useEffect, useState } from 'react';
import { Clock3, MessageCircle, Send } from 'lucide-react';
import { useSocket } from '../hooks/useSocket.js';
import * as collaborationService from '../services/collaboration.service.js';

const initials = (name = '') =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
const relativeTime = (date) => {
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - new Date(date).getTime()) / 60000),
  );
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return new Date(date).toLocaleDateString();
};

export default function TaskDiscussion({ workspaceId, projectId, taskId }) {
  const { socket } = useSocket();
  const [tab, setTab] = useState('comments');
  const [comments, setComments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setComments([]);
    setActivity([]);
    try {
      const [nextComments, nextActivity] = await Promise.all([
        collaborationService.listComments(workspaceId, projectId, taskId),
        collaborationService.listActivity(workspaceId, projectId, taskId),
      ]);
      setComments(nextComments);
      setActivity(nextActivity);
      setError('');
    } catch (requestError) {
      setError(requestError.userMessage || 'Could not load task discussion.');
    } finally {
      setLoading(false);
    }
  }, [workspaceId, projectId, taskId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!socket) return undefined;
    const onComment = (event) => {
      if (String(event.taskId) === String(taskId)) refresh();
    };
    const onActivity = (event) => {
      if (String(event.taskId) === String(taskId)) refresh();
    };
    socket.on('comment:added', onComment);
    socket.on('activity:new', onActivity);
    return () => {
      socket.off('comment:added', onComment);
      socket.off('activity:new', onActivity);
    };
  }, [socket, taskId, refresh]);

  const submit = async (event) => {
    event.preventDefault();
    if (!content.trim()) return;
    setSending(true);
    setError('');
    try {
      const comment = await collaborationService.createComment(
        workspaceId,
        projectId,
        taskId,
        content.trim(),
      );
      setComments((items) =>
        items.some((item) => item._id === comment._id) ? items : [...items, comment],
      );
      setContent('');
      refresh();
    } catch (requestError) {
      setError(requestError.userMessage || 'Could not post your comment.');
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
      <div
        className="mb-3 flex items-center gap-1 border-b border-slate-200 dark:border-slate-800"
        role="tablist"
        aria-label="Task updates"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'comments'}
          onClick={() => setTab('comments')}
          className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium ${tab === 'comments' ? 'border-brand-600 text-brand-700 dark:text-brand-300' : 'border-transparent text-slate-500'}`}
        >
          <MessageCircle className="h-3.5 w-3.5" /> Comments{' '}
          <span className="text-[10px]">{comments.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'activity'}
          onClick={() => setTab('activity')}
          className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium ${tab === 'activity' ? 'border-brand-600 text-brand-700 dark:text-brand-300' : 'border-transparent text-slate-500'}`}
        >
          <Clock3 className="h-3.5 w-3.5" /> Activity
        </button>
      </div>

      {tab === 'comments' ? (
        <>
          <div className="max-h-56 space-y-3 overflow-y-auto py-1" aria-live="polite">
            {loading ? (
              <p className="py-4 text-center text-xs text-slate-500">
                Loading discussion...
              </p>
            ) : comments.length ? (
              comments.map((comment) => (
                <article key={comment._id} className="flex gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[9px] font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                    {initials(comment.author?.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-semibold">
                        {comment.author?.name || 'Teammate'}
                      </span>
                      <time
                        className="text-[10px] text-slate-400"
                        dateTime={comment.createdAt}
                      >
                        {relativeTime(comment.createdAt)}
                      </time>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-slate-600 dark:text-slate-300">
                      {comment.content}
                    </p>
                  </div>
                </article>
              ))
            ) : (
              <p className="py-5 text-center text-xs text-slate-500">
                No comments yet. Start the conversation.
              </p>
            )}
          </div>
          <form onSubmit={submit} className="mt-3 flex items-end gap-2">
            <label htmlFor="task-comment" className="sr-only">
              Write a comment
            </label>
            <textarea
              id="task-comment"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              maxLength={2000}
              rows={2}
              placeholder="Write a comment... Use @Name to mention someone."
              className="input min-h-16 resize-y text-xs"
            />
            <button
              type="submit"
              className="btn-primary !px-3 !py-2"
              disabled={sending || !content.trim()}
              aria-label="Post comment"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </>
      ) : (
        <div className="max-h-64 space-y-3 overflow-y-auto py-1" aria-live="polite">
          {loading ? (
            <p className="py-4 text-center text-xs text-slate-500">Loading activity...</p>
          ) : activity.length ? (
            activity.map((item) => (
              <div key={item._id} className="flex gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[9px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {initials(item.actor?.name)}
                </span>
                <div>
                  <p className="text-xs leading-5">{item.summary}</p>
                  <time className="text-[10px] text-slate-400" dateTime={item.createdAt}>
                    {relativeTime(item.createdAt)}
                  </time>
                </div>
              </div>
            ))
          ) : (
            <p className="py-5 text-center text-xs text-slate-500">
              No activity recorded yet.
            </p>
          )}
        </div>
      )}
      {error && (
        <p className="mt-2 text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
