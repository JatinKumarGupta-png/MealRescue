import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../lib/api.js';
import { useAuth } from '../features/auth/AuthContext.jsx';
import { Alert, Badge, Button, Card, EmptyState, Spinner } from '../components/ui/index.jsx';
import { useToast } from '../components/ui/ToastProvider.jsx';

export default function RequestsPage() {
  const { user, loading: authLoading } = useAuth();
  const { addToast } = useToast();

  const [requests, setRequests] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [selectedVolunteer, setSelectedVolunteer] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const reqRes = await api.get('/requests');
      setRequests(reqRes.data?.data?.requests || []);

      if (user?.role === 'NGO') {
        try {
          const recRes = await api.get('/matching/ngos/recommended-listings');
          setRecommendations(recRes.data?.data?.recommendations || []);
        } catch {
          setRecommendations([]);
        }
      }

      if (user?.role === 'NGO' || user?.role === 'DONOR' || user?.role === 'ADMIN') {
        const volRes = await api.get('/users/volunteers/available');
        setVolunteers(volRes.data?.data?.volunteers || []);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load rescue requests'));
    } finally {
      setLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    if (!authLoading) {
      loadData();
    }
  }, [authLoading, loadData]);

  async function handleAction(id, action) {
    try {
      await api.patch(`/requests/${id}/${action}`);
      addToast(`Request ${action}ed`);
      loadData();
    } catch (err) {
      addToast(getErrorMessage(err, `Failed to ${action} request`), 'error');
    }
  }

  async function handleRequestRecommended(listingId) {
    try {
      await api.post('/requests', { listingId, note: 'Smart Match recommended request' });
      addToast('Rescue request submitted!');
      loadData();
    } catch (err) {
      addToast(getErrorMessage(err, 'Failed to submit request'), 'error');
    }
  }

  async function handleAssignVolunteer(rescueRequestId) {
    const volunteerId = selectedVolunteer[rescueRequestId] || volunteers[0]?.id;
    if (!volunteerId) {
      addToast('No available volunteer selected', 'error');
      return;
    }
    try {
      await api.post('/pickups', { rescueRequestId, volunteerId });
      addToast('Volunteer assigned for pickup!');
      loadData();
    } catch (err) {
      addToast(getErrorMessage(err, 'Failed to assign volunteer'), 'error');
    }
  }

  const toneForStatus = (status) => {
    if (status === 'ACCEPTED') return 'green';
    if (status === 'REJECTED' || status === 'CANCELLED') return 'red';
    return 'amber';
  };

  if (loading) return <Spinner label="Loading requests and smart matches..." />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Donation & Rescue Requests</h1>
        <p className="mt-1 text-sm text-slate-600">
          Transparent rule-based Smart Match scores help donors and NGOs coordinate rescues quickly.
        </p>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {user?.role === 'NGO' && recommendations.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">Smart Food Recommendations</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {recommendations.slice(0, 4).map((rec) => (
              <Card key={rec.listing.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900">{rec.listing.title}</h3>
                    <p className="text-xs text-slate-500">
                      {rec.listing.donorOrg?.name} • {rec.listing.estimatedMeals} meals
                    </p>
                  </div>
                  <Badge tone="green">Match {rec.score}/100</Badge>
                </div>
                <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-slate-600">
                  {rec.reasons.map((reason, idx) => (
                    <li key={idx}>{reason}</li>
                  ))}
                </ul>
                <div className="mt-4 flex justify-end">
                  <Button size="sm" onClick={() => handleRequestRecommended(rec.listing.id)}>
                    Request Rescue
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          {user?.role === 'DONOR' ? 'Incoming NGO Requests' : 'Rescue Requests'}
        </h2>

        {requests.length === 0 ? (
          <EmptyState
            title="No rescue requests yet"
            description="Requests submitted by verified NGOs will appear here with match scores."
          />
        ) : (
          <div className="space-y-4">
            {requests.map((reqItem) => (
              <Card key={reqItem.id} className="p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        {reqItem.listing?.title}
                      </h3>
                      <Badge tone={toneForStatus(reqItem.status)}>{reqItem.status}</Badge>
                      {reqItem.matchScore !== null && (
                        <Badge tone="blue">Match {reqItem.matchScore}/100</Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">
                      Donor: <span className="font-medium">{reqItem.listing?.donorOrg?.name}</span>{' '}
                      • NGO: <span className="font-medium">{reqItem.ngoOrg?.name}</span> •{' '}
                      {reqItem.listing?.estimatedMeals} meals
                    </p>
                    {Array.isArray(reqItem.matchReasons) && reqItem.matchReasons.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {reqItem.matchReasons.map((reason, idx) => (
                          <span
                            key={idx}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700"
                          >
                            {reason}
                          </span>
                        ))}
                      </div>
                    )}
                    {reqItem.note && (
                      <p className="text-xs italic text-slate-600">Note: {reqItem.note}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {user?.role === 'DONOR' && reqItem.status === 'PENDING' && (
                      <>
                        <Button size="sm" onClick={() => handleAction(reqItem.id, 'accept')}>
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleAction(reqItem.id, 'reject')}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                    {user?.role === 'NGO' && reqItem.status === 'PENDING' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAction(reqItem.id, 'cancel')}
                      >
                        Cancel Request
                      </Button>
                    )}
                  </div>
                </div>

                {reqItem.status === 'ACCEPTED' && (
                  <div className="mt-4 border-t border-slate-200 pt-3">
                    {reqItem.pickupAssignment ? (
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
                        <Badge tone="green">
                          Pickup: {reqItem.pickupAssignment.status}
                        </Badge>
                        <span>
                          Assigned Volunteer:{' '}
                          <strong>{reqItem.pickupAssignment.volunteer?.name}</strong>
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Select volunteer"
                          value={selectedVolunteer[reqItem.id] || volunteers[0]?.id || ''}
                          onChange={(e) =>
                            setSelectedVolunteer((prev) => ({
                              ...prev,
                              [reqItem.id]: e.target.value,
                            }))
                          }
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                        >
                          {volunteers.length === 0 ? (
                            <option value="">No available volunteers</option>
                          ) : (
                            volunteers.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.name} ({v.volunteerProfile?.vehicleType}, max{' '}
                                {v.volunteerProfile?.maxCapacityKg} kg)
                              </option>
                            ))
                          )}
                        </select>
                        <Button
                          size="sm"
                          disabled={volunteers.length === 0}
                          onClick={() => handleAssignVolunteer(reqItem.id)}
                        >
                          Assign Volunteer
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
