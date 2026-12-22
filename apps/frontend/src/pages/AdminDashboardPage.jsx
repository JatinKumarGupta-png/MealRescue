import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../lib/api.js';
import { Alert, Badge, Button, Card, EmptyState, Spinner } from '../components/ui/index.jsx';
import { AdminVerificationPanel } from '../features/admin/AdminVerificationPanel.jsx';
import { useToast } from '../components/ui/ToastProvider.jsx';

export default function AdminDashboardPage() {
  const { addToast } = useToast();
  const [organizations, setOrganizations] = useState([]);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [orgRes, userRes, reportRes, logRes] = await Promise.all([
        api.get('/admin/organizations'),
        api.get('/admin/users'),
        api.get('/admin/safety-reports'),
        api.get('/admin/audit-logs'),
      ]);
      setOrganizations(orgRes.data?.data?.organizations || []);
      setUsers(userRes.data?.data?.users || []);
      setReports(reportRes.data?.data?.reports || []);
      setAuditLogs(logRes.data?.data?.logs || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load admin console'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  async function handleToggleSuspend(u) {
    try {
      await api.patch(`/admin/users/${u.id}/status`, { isSuspended: !u.isSuspended });
      addToast(u.isSuspended ? 'User reactivated' : 'User suspended');
      loadAdminData();
    } catch (err) {
      addToast(getErrorMessage(err, 'Could not update user status'), 'error');
    }
  }

  async function handleResolveReport(reportId, status) {
    try {
      await api.patch(`/admin/safety-reports/${reportId}`, {
        status,
        resolutionNote: `Marked ${status} by administrator`,
      });
      addToast(`Safety report marked ${status}`);
      loadAdminData();
    } catch (err) {
      addToast(getErrorMessage(err, 'Could not update safety report'), 'error');
    }
  }

  if (loading) return <Spinner label="Loading admin governance console..." />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Governance Console</h1>
        <p className="mt-1 text-sm text-slate-600">
          Verify NGOs, manage user status, resolve food safety reports, and review audit logs.
        </p>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Organization & NGO Verifications</h2>
        <AdminVerificationPanel organizations={organizations} onRefresh={loadAdminData} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Food Safety Reports</h2>
        {reports.length === 0 ? (
          <EmptyState
            title="No safety reports"
            description="Reported food safety issues will appear here for review."
          />
        ) : (
          <div className="space-y-3">
            {reports.map((r) => (
              <Card
                key={r.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{r.listing?.title}</h3>
                    <Badge tone={r.status === 'OPEN' ? 'red' : 'green'}>{r.status}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Reason: {r.reason} • Reported by {r.reportedBy?.name}
                  </p>
                </div>
                {r.status === 'OPEN' && (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handleResolveReport(r.id, 'RESOLVED')}>
                      Resolve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleResolveReport(r.id, 'DISMISSED')}
                    >
                      Dismiss
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">User Accounts</h2>
        <div className="space-y-2">
          {users.map((u) => (
            <Card
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
            >
              <div>
                <span className="font-semibold text-slate-900">{u.name}</span>{' '}
                <span className="text-xs text-slate-500">({u.email})</span>
                <div className="mt-0.5 flex gap-2">
                  <Badge tone="blue">{u.role}</Badge>
                  {u.isSuspended && <Badge tone="red">SUSPENDED</Badge>}
                </div>
              </div>
              {u.role !== 'ADMIN' && (
                <Button
                  size="sm"
                  variant={u.isSuspended ? 'outline' : 'danger'}
                  onClick={() => handleToggleSuspend(u)}
                >
                  {u.isSuspended ? 'Reactivate' : 'Suspend'}
                </Button>
              )}
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Recent Audit Logs</h2>
        <Card className="divide-y divide-slate-100 p-4 text-xs">
          {auditLogs.slice(0, 15).map((log) => (
            <div key={log.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span>
                <strong>{log.action}</strong> on {log.entityType} ({log.entityId.slice(0, 8)}…) by{' '}
                {log.actor?.email || 'system'}
              </span>
              <span className="text-slate-400">{new Date(log.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </Card>
      </section>
    </div>
  );
}
