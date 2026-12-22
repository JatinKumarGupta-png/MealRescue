import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../lib/api.js';
import { Alert, Button, Card, Spinner } from '../components/ui/index.jsx';
import { OrganizationSetupCard } from '../features/organizations/OrganizationSetupCard.jsx';

export default function NgoDashboardPage() {
  const [org, setOrg] = useState(null);
  const [impact, setImpact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNgoData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [orgRes, impactRes] = await Promise.all([
        api.get('/organizations/mine'),
        api.get('/impact/my'),
      ]);
      const orgs = orgRes.data?.data?.organizations || [];
      setOrg(orgs[0] || null);
      setImpact(impactRes.data?.data?.impact || null);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load NGO dashboard'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNgoData();
  }, [loadNgoData]);

  if (loading) return <Spinner label="Loading NGO dashboard..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">NGO Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage verification status, meal capacity, smart food matches, and volunteer pickups.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/listings">
            <Button>Discover Food</Button>
          </Link>
          <Link to="/requests">
            <Button variant="outline">Smart Matches & Requests</Button>
          </Link>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {org && org.verificationStatus !== 'VERIFIED' && (
        <Alert type="warning" title={`Verification Status: ${org.verificationStatus}`}>
          Only VERIFIED NGOs can submit rescue requests. Upload your registration document below so
          an Administrator can review and approve your organization.
        </Alert>
      )}

      {impact && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card className="p-4">
            <p className="text-xs text-slate-500">Meals Received (Delivered)</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{impact.mealsRescued || 0}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">Completed Rescues</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {impact.completedDeliveries || 0}
            </p>
          </Card>
        </div>
      )}

      <OrganizationSetupCard role="NGO" organization={org} onSaved={() => loadNgoData()} />
    </div>
  );
}
