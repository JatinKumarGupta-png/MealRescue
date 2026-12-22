import api, { getErrorMessage } from '../../lib/api.js';
import { Badge, Button, Card, EmptyState } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/ToastProvider.jsx';

export function AdminVerificationPanel({ organizations = [], onRefresh }) {
  const { addToast } = useToast();

  async function handleVerify(orgId, status) {
    try {
      await api.patch(`/admin/organizations/${orgId}/verify`, { status });
      addToast(`Organization marked ${status}`);
      onRefresh?.();
    } catch (err) {
      addToast(getErrorMessage(err, 'Verification update failed'), 'error');
    }
  }

  if (organizations.length === 0) {
    return (
      <EmptyState
        title="No organizations registered"
        description="Organizations awaiting verification will appear here."
      />
    );
  }

  return (
    <div className="space-y-3">
      {organizations.map((org) => (
        <Card key={org.id} className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold text-slate-900">{org.name}</h3>
              <Badge tone="blue">{org.type}</Badge>
              <Badge
                tone={
                  org.verificationStatus === 'VERIFIED'
                    ? 'green'
                    : org.verificationStatus === 'REJECTED'
                    ? 'red'
                    : 'amber'
                }
              >
                {org.verificationStatus}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              {org.address}, {org.city} • Phone: {org.contactPhone}
              {org.capacityMeals ? ` • Capacity: ${org.capacityMeals} meals/day` : ''}
            </p>
            {org.verificationDocUrl && (
              <a
                href={org.verificationDocUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block text-xs font-medium text-emerald-700 hover:underline"
              >
                Inspect Verification Doc
              </a>
            )}
          </div>

          <div className="flex gap-2">
            {org.verificationStatus !== 'VERIFIED' && (
              <Button size="sm" onClick={() => handleVerify(org.id, 'VERIFIED')}>
                Approve
              </Button>
            )}
            {org.verificationStatus !== 'REJECTED' && (
              <Button size="sm" variant="danger" onClick={() => handleVerify(org.id, 'REJECTED')}>
                Reject
              </Button>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}
