import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../lib/api.js';
import { Alert, Badge, Button, Card, EmptyState, Spinner } from '../components/ui/index.jsx';
import { useToast } from '../components/ui/ToastProvider.jsx';

export default function NotificationsPage({ onUnreadChange }) {
  const { addToast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/notifications');
      const data = res.data?.data || { notifications: [], unreadCount: 0 };
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
      onUnreadChange?.(data.unreadCount);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load notifications'));
    } finally {
      setLoading(false);
    }
  }, [onUnreadChange]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  async function markRead(id) {
    try {
      await api.patch(`/notifications/${id}/read`);
      loadNotifications();
    } catch (err) {
      addToast(getErrorMessage(err, 'Failed to update notification'), 'error');
    }
  }

  async function markAllRead() {
    try {
      await api.patch('/notifications/read-all');
      addToast('All notifications marked as read');
      loadNotifications();
    } catch (err) {
      addToast(getErrorMessage(err, 'Failed to mark all read'), 'error');
    }
  }

  if (loading) return <Spinner label="Loading notifications..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-600">{unreadCount} unread updates</p>
        </div>
        {unreadCount > 0 && (
          <Button size="sm" variant="outline" onClick={markAllRead}>
            Mark All Read
          </Button>
        )}
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {notifications.length === 0 ? (
        <EmptyState
          title="You are all caught up"
          description="Rescue request updates, verification approvals, and pickup alerts will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <Card
              key={n.id}
              className={`flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center ${
                !n.isRead ? 'border-emerald-300 bg-emerald-50/40' : ''
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-slate-900">{n.title}</h2>
                  {!n.isRead && <Badge tone="green">Unread</Badge>}
                </div>
                <p className="mt-1 text-sm text-slate-700">{n.message}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
              {!n.isRead && (
                <Button size="sm" variant="outline" onClick={() => markRead(n.id)}>
                  Mark Read
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
