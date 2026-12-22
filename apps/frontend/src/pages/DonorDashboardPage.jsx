import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../lib/api.js';
import { Alert, Badge, Button, Card, EmptyState, Spinner } from '../components/ui/index.jsx';
import { OrganizationSetupCard } from '../features/organizations/OrganizationSetupCard.jsx';
import { CreateListingForm } from '../features/listings/CreateListingForm.jsx';
import { useToast } from '../components/ui/ToastProvider.jsx';

export default function DonorDashboardPage() {
  const { addToast } = useToast();
  const [org, setOrg] = useState(null);
  const [listings, setListings] = useState([]);
  const [impact, setImpact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDonorData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [orgRes, listRes, impactRes] = await Promise.all([
        api.get('/organizations/mine'),
        api.get('/listings/mine'),
        api.get('/impact/my'),
      ]);
      const orgs = orgRes.data?.data?.organizations || [];
      setOrg(orgs[0] || null);
      setListings(listRes.data?.data?.listings || []);
      setImpact(impactRes.data?.data?.impact || null);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load donor dashboard'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDonorData();
  }, [loadDonorData]);

  async function handleCancelListing(id) {
    try {
      await api.patch(`/listings/${id}/cancel`);
      addToast('Listing cancelled');
      loadDonorData();
    } catch (err) {
      addToast(getErrorMessage(err, 'Failed to cancel listing'), 'error');
    }
  }

  if (loading) return <Spinner label="Loading donor workspace..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Donor / Canteen Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Publish surplus meals, manage incoming NGO requests, and track rescue deliveries.
          </p>
        </div>
        <Link to="/requests">
          <Button variant="outline">Review Incoming Requests</Button>
        </Link>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {impact && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card className="p-4">
            <p className="text-xs text-slate-500">Meals Rescued (Delivered)</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{impact.mealsRescued || 0}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">Completed Deliveries</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {impact.completedDeliveries || 0}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">Active Surplus Listings</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{impact.activeListings || 0}</p>
          </Card>
        </div>
      )}

      <OrganizationSetupCard role="DONOR" organization={org} onSaved={() => loadDonorData()} />

      {org && <CreateListingForm organization={org} onCreated={() => loadDonorData()} />}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">My Published Food Listings</h2>
        {listings.length === 0 ? (
          <EmptyState
            title="No food listings yet"
            description="Publish your first surplus food batch above."
          />
        ) : (
          <div className="space-y-3">
            {listings.map((item) => (
              <Card
                key={item.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{item.title}</h3>
                    <Badge
                      tone={
                        item.status === 'DELIVERED' || item.status === 'AVAILABLE'
                          ? 'green'
                          : item.status === 'RESERVED' || item.status === 'PICKED_UP'
                          ? 'blue'
                          : 'slate'
                      }
                    >
                      {item.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {item.quantity} {item.unit} • {item.estimatedMeals} meals • Requests:{' '}
                    {item.rescueRequests?.length || 0}
                  </p>
                </div>
                {(item.status === 'AVAILABLE' || item.status === 'RESERVED') && (
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => handleCancelListing(item.id)}
                  >
                    Cancel Listing
                  </Button>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
