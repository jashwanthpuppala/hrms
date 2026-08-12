import React, { useState, useEffect, useCallback } from 'react';
import { 
  Bell, CheckCheck, Send, Info, CheckCircle2, AlertTriangle, AlertCircle, 
  Trash2, Filter, Sparkles, UserCheck, Megaphone
} from 'lucide-react';
import { notificationService, NotificationItem } from '@/services/notificationService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

export const NotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const isAdminOrHR = user?.role === 'ADMIN' || user?.role === 'HR';

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | 'UNREAD' | 'SUCCESS' | 'INFO' | 'WARNING' | 'DANGER'>('ALL');

  // Broadcast Announcement Modal State
  const [isBroadcastModalOpen, setIsBroadcastModalOpen] = useState(false);
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementMessage, setAnnouncementMessage] = useState('');
  const [announcementType, setAnnouncementType] = useState<'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER'>('INFO');
  const [submitting, setSubmitting] = useState(false);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationService.getNotifications();
      setNotifications(res.notifications);
      setUnreadCount(res.unread_count);
    } catch (err: any) {
      console.error('Failed to load notifications page:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkAsRead = async (id: number) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      toast('success', 'Notification Read', 'Marked notification as read.');
    } catch (err) {
      toast('error', 'Update Failed', 'Unable to mark notification as read.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
      toast('success', 'All Read', 'Marked all notifications as read.');
    } catch (err) {
      toast('error', 'Update Failed', 'Unable to mark all notifications as read.');
    }
  };

  const handleBroadcastSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await notificationService.broadcastNotification({
        title: announcementTitle,
        message: announcementMessage,
        type: announcementType
      });
      toast('success', 'Broadcast Sent', res.message || 'Notification broadcasted to users.');
      setIsBroadcastModalOpen(false);
      setAnnouncementTitle('');
      setAnnouncementMessage('');
      await fetchNotifications();
    } catch (err: any) {
      toast('error', 'Broadcast Failed', err.response?.data?.detail || 'Server error');
    } finally {
      setSubmitting(false);
    }
  };

  // Filtered Notifications List
  const filteredNotifications = notifications.filter((n) => {
    if (selectedFilter === 'UNREAD') return !n.is_read;
    if (selectedFilter !== 'ALL') return n.type === selectedFilter;
    return true;
  });

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'SUCCESS':
        return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case 'WARNING':
        return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'DANGER':
        return <AlertCircle className="w-5 h-5 text-rose-500" />;
      default:
        return <Info className="w-5 h-5 text-indigo-500" />;
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* HEADER COMMAND BANNER */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 text-[10px] font-bold bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30 uppercase tracking-widest flex items-center gap-1">
                <Bell className="w-3 h-3" /> NOTIFICATION CENTER
              </span>
              <span className="text-xs text-slate-400">NEUZEN AI HRMS</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight">
              Real-Time In-App Notification Center & Broadcast Portal
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-md">
              Centralized notification hub tracking leave updates, payroll releases, policy announcements, and system security alerts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
            {unreadCount > 0 && (
              <Button
                variant="outline"
                size="lg"
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 font-bold"
                onClick={handleMarkAllRead}
                leftIcon={<CheckCheck className="w-4 h-4" />}
              >
                Mark All Read ({unreadCount})
              </Button>
            )}

            {isAdminOrHR && (
              <Button
                variant="primary"
                size="lg"
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-indigo-600/30"
                onClick={() => setIsBroadcastModalOpen(true)}
                leftIcon={<Megaphone className="w-5 h-5" />}
              >
                BROADCAST ANNOUNCEMENT
              </Button>
            )}
          </div>
        </div>

        {/* NOTIFICATION STATS SUMMARY */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-800 relative z-10">
          <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Total Notifications</span>
            <div className="flex items-center space-x-2 mt-1">
              <Bell className="w-4 h-4 text-indigo-400" />
              <span className="text-xl font-bold text-white">{notifications.length} Total</span>
            </div>
          </div>

          <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Unread Alerts</span>
            <div className="flex items-center space-x-2 mt-1">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span className="text-xl font-bold text-white">{unreadCount} Unread</span>
            </div>
          </div>

          <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">System Updates</span>
            <div className="flex items-center space-x-2 mt-1">
              <Info className="w-4 h-4 text-purple-400" />
              <span className="text-xl font-bold text-white">
                {notifications.filter((n) => n.type === 'INFO').length} Info
              </span>
            </div>
          </div>

          <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/40">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Success Approvals</span>
            <div className="flex items-center space-x-2 mt-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span className="text-xl font-bold text-white">
                {notifications.filter((n) => n.type === 'SUCCESS').length} Success
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* FILTER TABS & STREAM */}
      <div className="space-y-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-2">Category Filter:</span>
          {[
            { key: 'ALL', label: 'All Notifications' },
            { key: 'UNREAD', label: `Unread (${unreadCount})` },
            { key: 'SUCCESS', label: 'Success & Approvals' },
            { key: 'INFO', label: 'System Info' },
            { key: 'WARNING', label: 'Warnings' },
            { key: 'DANGER', label: 'Alerts' }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setSelectedFilter(tab.key as any)}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
                selectedFilter === tab.key
                  ? 'bg-slate-900 text-white shadow-md shadow-slate-900/20'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* NOTIFICATIONS STREAM LIST */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-2xs overflow-hidden p-6">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-20 w-full rounded-2xl" />
              <Skeleton className="h-20 w-full rounded-2xl" />
            </div>
          ) : filteredNotifications.length === 0 ? (
            <EmptyState
              title="No Notifications Found"
              description={`No notification alerts match the selected filter '${selectedFilter}'.`}
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredNotifications.map((n) => (
                <div
                  key={n.id}
                  className={`py-4 px-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                    !n.is_read ? 'bg-indigo-50/40 border border-indigo-100' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start space-x-3.5">
                    <div className="mt-1 p-2.5 bg-white rounded-xl shadow-2xs border border-slate-200">
                      {getTypeIcon(n.type)}
                    </div>

                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="text-sm font-bold text-slate-900">{n.title}</h4>
                        {!n.is_read && (
                          <span className="w-2 h-2 rounded-full bg-indigo-600 inline-block animate-ping" />
                        )}
                      </div>

                      <p className="text-xs text-slate-600 mt-1 leading-relaxed max-w-2xl">
                        {n.message}
                      </p>

                      <span className="text-[10px] font-mono text-slate-400 mt-2 block">
                        Received: {n.created_at}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 self-end sm:self-center">
                    <Badge variant={
                      n.type === 'SUCCESS' ? 'success' :
                      n.type === 'WARNING' ? 'warning' :
                      n.type === 'DANGER' ? 'danger' : 'info'
                    }>
                      {n.type}
                    </Badge>

                    {!n.is_read && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleMarkAsRead(n.id)}
                        leftIcon={<CheckCheck className="w-3.5 h-3.5" />}
                      >
                        Mark Read
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* BROADCAST ANNOUNCEMENT MODAL */}
      <Modal
        isOpen={isBroadcastModalOpen}
        onClose={() => setIsBroadcastModalOpen(false)}
        title="Broadcast System Announcement"
      >
        <form onSubmit={handleBroadcastSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Announcement Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Q3 Company Operations & Policy Update"
              value={announcementTitle}
              onChange={(e) => setAnnouncementTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Alert Category</label>
            <select
              value={announcementType}
              onChange={(e) => setAnnouncementType(e.target.value as any)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="INFO">INFO - System Information</option>
              <option value="SUCCESS">SUCCESS - Positive Update / Approval</option>
              <option value="WARNING">WARNING - Important Notice</option>
              <option value="DANGER">DANGER - Critical Alert</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Announcement Message Body</label>
            <textarea
              rows={4}
              required
              placeholder="Enter detailed message to broadcast to all company employees..."
              value={announcementMessage}
              onChange={(e) => setAnnouncementMessage(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsBroadcastModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={submitting} leftIcon={<Send className="w-4 h-4" />}>
              Broadcast to All Users
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
