import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Circle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth.js';
import { useSocket } from '../hooks/useSocket.js';
import * as notificationService from '../services/notification.service.js';

const relativeTime = (date) => {
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - new Date(date).getTime()) / 60000),
  );
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};

export default function NotificationBell() {
  const { user } = useAuth();
  const userId = user?._id;
  const { socket } = useSocket();
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) return undefined;
    let active = true;
    setNotifications([]);
    setUnreadCount(0);
    notificationService
      .listNotifications()
      .then(({ notifications: items, unreadCount: count }) => {
        if (active) {
          setNotifications(items);
          setUnreadCount(count);
        }
      })
      .catch((error) =>
        toast.error(error.userMessage || 'Could not load notifications.'),
      );
    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!socket) return undefined;
    const onNotification = (notification) => {
      setNotifications((items) =>
        [notification, ...items.filter((item) => item._id !== notification._id)].slice(
          0,
          50,
        ),
      );
      setUnreadCount((count) => count + 1);
    };
    socket.on('notification:new', onNotification);
    return () => socket.off('notification:new', onNotification);
  }, [socket]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const markAll = async () => {
    setLoading(true);
    try {
      await notificationService.markAllRead();
      setNotifications((items) => items.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      toast.error(error.userMessage || 'Could not mark notifications as read.');
    } finally {
      setLoading(false);
    }
  };

  const openNotification = async (item) => {
    setOpen(false);
    if (!item.isRead) {
      try {
        await notificationService.markRead(item._id);
        setNotifications((items) =>
          items.map((notification) =>
            notification._id === item._id
              ? { ...notification, isRead: true }
              : notification,
          ),
        );
        setUnreadCount((count) => Math.max(0, count - 1));
      } catch (error) {
        toast.error(error.userMessage || 'Could not update notification.');
      }
    }
    if (item.project?._id) navigate(`/app/projects/${item.project._id}/board`);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        className="icon-button relative"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>
      {open && (
        <section
          className="card absolute right-0 top-11 z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden shadow-xl"
          aria-label="Notifications"
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <h2 className="font-semibold">Notifications</h2>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs text-brand-600 disabled:opacity-50 dark:text-brand-400"
              onClick={markAll}
              disabled={!unreadCount || loading}
            >
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </button>
          </div>
          <div className="max-h-[min(26rem,70vh)] overflow-y-auto">
            {notifications.length ? (
              notifications.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => openNotification(item)}
                  className={`flex w-full gap-3 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60 ${item.isRead ? '' : 'bg-brand-50/50 dark:bg-brand-500/5'}`}
                >
                  <span className="mt-1 shrink-0 text-brand-500">
                    {item.isRead ? (
                      <span className="block h-2 w-2" />
                    ) : (
                      <Circle className="h-2 w-2 fill-current" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{item.title}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      {item.message}
                    </span>
                    <span className="mt-1 block text-[10px] text-slate-400">
                      {item.project?.name} · {relativeTime(item.createdAt)}
                    </span>
                  </span>
                </button>
              ))
            ) : (
              <p className="px-4 py-8 text-center text-sm text-slate-500">
                You’re all caught up.
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
