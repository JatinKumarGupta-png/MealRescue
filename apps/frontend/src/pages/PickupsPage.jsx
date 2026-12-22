import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../lib/api.js';
import { useAuth } from '../features/auth/AuthContext.jsx';
import { Alert, Badge, Button, Card, EmptyState, Spinner } from '../components/ui/index.jsx';
import { useToast } from '../components/ui/ToastProvider.jsx';
import { FoodMap } from '../components/maps/FoodMap.jsx';

const STEPS = ['ASSIGNED', 'PICKED_UP', 'DELIVERED'];

export default function PickupsPage() {
  const { user, loading: authLoading } = useAuth();
  const { addToast } = useToast();

  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [failingId, setFailingId] = useState(null);
  const [failureReason, setFailureReason] = useState('');

  const loadPickups = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/pickups');
      setPickups(res.data?.data?.pickups || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load pickup tasks'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      loadPickups();
    }
  }, [authLoading, loadPickups]);

  async function handleAcknowledge(id) {
    try {
      await api.patch(`/pickups/${id}/acknowledge`);
      addToast('Pickup task acknowledged');
      loadPickups();
    } catch (err) {
      addToast(getErrorMessage(err, 'Could not acknowledge task'), 'error');
    }
  }

  async function handleStatusUpdate(id, status, extra = {}) {
    try {
      await api.patch(`/pickups/${id}/status`, { status, ...extra });
      addToast(`Pickup marked as ${status}`);
      setFailingId(null);
      setFailureReason('');
      loadPickups();
    } catch (err) {
      addToast(getErrorMessage(err, 'Status update failed'), 'error');
    }
  }

  if (loading) return <Spinner label="Loading pickup assignments..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pickup & Delivery Tracking</h1>
        <p className="mt-1 text-sm text-slate-600">
          Track food rescue transport from donor pickup to verified NGO delivery.
        </p>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {pickups.length === 0 ? (
        <EmptyState
          title="No pickup tasks found"
          description="Accepted rescue requests with assigned volunteers will appear here."
        />
      ) : (
        <div className="space-y-4">
          {pickups.map((p) => {
            const activeStepIndex = STEPS.indexOf(p.status);
            return (
              <Card key={p.id} className="p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-slate-900">{p.listing?.title}</h2>
                      <Badge
                        tone={
                          p.status === 'DELIVERED'
                            ? 'green'
                            : p.status === 'FAILED' || p.status === 'CANCELLED'
                            ? 'red'
                            : 'blue'
                        }
                      >
                        {p.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Volunteer: <strong>{p.volunteer?.name}</strong> (
                      {p.volunteer?.volunteerProfile?.vehicleType || 'Vehicle'}) •{' '}
                      {p.listing?.estimatedMeals} meals
                    </p>
                  </div>

                  {user?.role === 'VOLUNTEER' && (
                    <div className="flex flex-wrap gap-2">
                      {p.status === 'ASSIGNED' && !p.acknowledgedAt && (
                        <Button size="sm" variant="outline" onClick={() => handleAcknowledge(p.id)}>
                          Acknowledge
                        </Button>
                      )}
                      {p.status === 'ASSIGNED' && (
                        <Button size="sm" onClick={() => handleStatusUpdate(p.id, 'PICKED_UP')}>
                          Mark Picked Up
                        </Button>
                      )}
                      {p.status === 'PICKED_UP' && (
                        <Button size="sm" onClick={() => handleStatusUpdate(p.id, 'DELIVERED')}>
                          Mark Delivered
                        </Button>
                      )}
                      {(p.status === 'ASSIGNED' || p.status === 'PICKED_UP') && (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => setFailingId((prev) => (prev === p.id ? null : p.id))}
                        >
                          Report Failed
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {/* Progress Stepper */}
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {STEPS.map((step, idx) => {
                    const reached = activeStepIndex >= idx && p.status !== 'FAILED' && p.status !== 'CANCELLED';
                    return (
                      <div
                        key={step}
                        className={`rounded-lg border px-3 py-2 text-center text-xs font-semibold ${
                          reached
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-slate-50 text-slate-400'
                        }`}
                      >
                        {step.replace('_', ' ')}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="font-semibold text-slate-700">Pickup Location (Donor)</p>
                    <p className="mt-0.5 text-slate-900">{p.listing?.donorOrg?.name}</p>
                    <p className="text-slate-600">{p.listing?.pickupAddress}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="font-semibold text-slate-700">Drop-off Location (NGO)</p>
                    <p className="mt-0.5 text-slate-900">{p.rescueRequest?.ngoOrg?.name}</p>
                    <p className="text-slate-600">
                      {p.rescueRequest?.ngoOrg?.address}, {p.rescueRequest?.ngoOrg?.city}
                    </p>
                  </div>
                </div>

                {typeof p.listing?.latitude === 'number' &&
                  typeof p.rescueRequest?.ngoOrg?.latitude === 'number' && (
                    <div className="mt-3">
                      <FoodMap
                        height="200px"
                        markers={[
                          {
                            id: `${p.id}-pickup`,
                            latitude: p.listing.latitude,
                            longitude: p.listing.longitude,
                            title: `Pickup: ${p.listing?.donorOrg?.name || 'Donor'}`,
                            subtitle: p.listing.pickupAddress,
                            color: '#d97706',
                            badge: 'P',
                          },
                          {
                            id: `${p.id}-drop`,
                            latitude: p.rescueRequest.ngoOrg.latitude,
                            longitude: p.rescueRequest.ngoOrg.longitude,
                            title: `Drop-off: ${p.rescueRequest.ngoOrg.name}`,
                            subtitle: p.rescueRequest.ngoOrg.address,
                            color: '#059669',
                            badge: 'D',
                          },
                        ]}
                      />
                    </div>
                  )}

                {p.failureReason && (
                  <Alert type="error" className="mt-3">
                    Failure Reason: {p.failureReason}
                  </Alert>
                )}

                {failingId === p.id && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleStatusUpdate(p.id, 'FAILED', { failureReason });
                    }}
                    className="mt-3 flex gap-2"
                  >
                    <input
                      type="text"
                      value={failureReason}
                      onChange={(e) => setFailureReason(e.target.value)}
                      placeholder="Explain reason for pickup/delivery failure..."
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      required
                    />
                    <Button type="submit" size="sm" variant="danger">
                      Confirm Failure
                    </Button>
                  </form>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
