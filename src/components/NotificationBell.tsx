import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Package, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  markAllNotificationsRead,
  markNotificationRead,
  subscribeNotifications,
} from '../services/db';
import type { AppNotification } from '../types';
import { formatOrderDate } from '../utils/format';

export function NotificationBell() {
  const { user, isUserAdmin, userRole } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    if (!user?.uid) {
      setNotifications([]);
      return;
    }
    const unsub = subscribeNotifications(
      user.uid,
      isUserAdmin,
      (items) => setNotifications(items),
      (err) => console.error('Notification sync error:', err)
    );
    return () => unsub();
  }, [user?.uid, isUserAdmin]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  if (!user) return null;

  const handleNotificationClick = async (note: AppNotification) => {
    if (!note.read) {
      void markNotificationRead(note.id).catch(() => {});
    }
    setOpen(false);
    if (note.type === 'dispute' && isUserAdmin) {
      navigate('/admin', { state: { tab: 'disputes' } });
    } else if (note.type === 'verification') {
      navigate(userRole === 'admin' ? '/admin' : '/vendor');
    } else if (note.type === 'order' && note.storeId && (userRole === 'vendor' || isUserAdmin)) {
      navigate('/vendor', { state: { tab: 'orders' } });
    } else if (note.orderId) {
      navigate('/orders');
    }
  };

  const handleMarkAll = async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    void markAllNotificationsRead(unread).catch(() => {});
  };

  const getIcon = (note: AppNotification) => {
    if (note.type === 'dispute') return <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />;
    if (note.type === 'verification')
      return <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />;
    return <Package className="w-4 h-4 text-[#0A0A0A] shrink-0" />;
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        className="relative min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#0A0A0A] bg-white border-[1.5px] border-[#0A0A0A] rounded-lg hover:bg-[#C8FF00] transition-colors shrink-0 cursor-pointer"
      >
        <Bell className="w-4 h-4 stroke-[2.2]" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 inline-flex items-center justify-center text-[10px] font-extrabold text-white bg-rose-600 border-[1.5px] border-[#0A0A0A] rounded-full tabular-nums">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label="In-app notifications"
            className="fixed sm:absolute right-3 sm:right-0 top-[4.5rem] sm:top-auto sm:mt-2 left-3 sm:left-auto sm:w-96 z-50 bg-white border-[1.5px] border-[#0A0A0A] shadow-[5px_5px_0px_#0A0A0A] rounded-xl overflow-hidden flex flex-col max-h-[70vh]"
          >
            <div className="px-4 py-3 bg-[#F7F5F0] border-b-[1.5px] border-[#0A0A0A] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="text-sm font-extrabold text-[#0A0A0A]">Notifications</h3>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-extrabold bg-[#C8FF00] text-[#0A0A0A] border border-[#0A0A0A] rounded tabular-nums">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleMarkAll()}
                    className="min-h-[36px] inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-[#0A0A0A] hover:bg-[#C8FF00] rounded-md cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark all read</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close notifications"
                  className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-md hover:bg-[#EAE6DC] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#0A0A0A]/10">
              {notifications.length === 0 ? (
                <div className="px-5 py-10 text-center">
                  <Bell className="w-6 h-6 text-[#737373] mx-auto mb-2" />
                  <p className="text-sm font-extrabold text-[#0A0A0A]">You're all caught up</p>
                  <p className="mt-1 text-xs text-[#525252]">
                    Order updates, handoff alerts, and verification changes will appear here.
                  </p>
                </div>
              ) : (
                notifications.map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => void handleNotificationClick(note)}
                    className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                      note.read ? 'bg-white hover:bg-[#F7F5F0]' : 'bg-[#C8FF00]/18 hover:bg-[#C8FF00]/30'
                    }`}
                  >
                    <div className="mt-0.5 w-8 h-8 rounded-lg bg-white border border-[#0A0A0A]/25 flex items-center justify-center shrink-0">
                      {getIcon(note)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-extrabold text-[#0A0A0A] truncate">
                          {note.title}
                        </p>
                        {!note.read && (
                          <span
                            aria-label="Unread"
                            className="w-2 h-2 rounded-full bg-rose-600 shrink-0"
                          />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#3F3F46] leading-snug line-clamp-2">
                        {note.message}
                      </p>
                      <p className="mt-1 text-[10px] font-semibold text-[#737373]">
                        {formatOrderDate(note.createdAt)}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
