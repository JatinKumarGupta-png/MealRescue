import { useCallback, useEffect, useState } from 'react';
import { Clock, Map as MapIcon, List as ListIcon, MapPin, ShieldAlert, Utensils } from 'lucide-react';
import api, { getErrorMessage } from '../lib/api.js';
import { useAuth } from '../features/auth/AuthContext.jsx';
import { Alert, Badge, Button, Card, EmptyState, Spinner } from '../components/ui/index.jsx';
import { useToast } from '../components/ui/ToastProvider.jsx';
import { FoodMap } from '../components/maps/FoodMap.jsx';

export default function ListingsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [minMeals, setMinMeals] = useState('');
  const [reportingId, setReportingId] = useState(null);
  const [reportReason, setReportReason] = useState('');
  const [viewMode, setViewMode] = useState('list');

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { status: 'AVAILABLE' };
      if (search.trim()) params.search = search.trim();
      if (category) params.category = category;
      if (minMeals) params.minMeals = minMeals;

      const res = await api.get('/listings', { params });
      setListings(res.data?.data?.listings || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load available food listings'));
    } finally {
      setLoading(false);
    }
  }, [search, category, minMeals]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  async function handleRequestRescue(listingId) {
    try {
      await api.post('/requests', { listingId, note: 'Ready to coordinate pickup promptly' });
      addToast('Rescue request submitted!');
      fetchListings();
    } catch (err) {
      addToast(getErrorMessage(err, 'Could not submit rescue request'), 'error');
    }
  }

  async function handleReportSubmit(e, listingId) {
    e.preventDefault();
    if (!reportReason.trim()) return;
    try {
      await api.post(`/listings/${listingId}/safety-reports`, {
        reason: reportReason.trim(),
      });
      addToast('Safety report submitted for admin review');
      setReportingId(null);
      setReportReason('');
    } catch (err) {
      addToast(getErrorMessage(err, 'Failed to submit safety report'), 'error');
    }
  }

  const verifiedNgoOrg = user?.memberships?.find(
    (m) => m.organization?.type === 'NGO' && m.organization?.verificationStatus === 'VERIFIED'
  )?.organization;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Available Surplus Food</h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse real-time edible surplus listings with donor storage and deadline details.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search food or address..."
            aria-label="Search food listings"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Categories</option>
            <option value="COOKED_MEALS">Cooked Meals</option>
            <option value="BAKERY">Bakery</option>
            <option value="PRODUCE">Fresh Produce</option>
            <option value="PACKAGED">Packaged</option>
            <option value="BEVERAGES">Beverages</option>
            <option value="OTHER">Other</option>
          </select>
          <input
            type="number"
            min="1"
            value={minMeals}
            onChange={(e) => setMinMeals(e.target.value)}
            placeholder="Min meals"
            aria-label="Minimum meals"
            className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                viewMode === 'list' ? 'bg-emerald-600 text-white' : 'text-slate-600'
              }`}
            >
              <ListIcon className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                viewMode === 'map' ? 'bg-emerald-600 text-white' : 'text-slate-600'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map
            </button>
          </div>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {loading ? (
        <Spinner label="Loading surplus listings..." />
      ) : listings.length === 0 ? (
        <EmptyState
          title="No matching food listings right now"
          description="Try clearing your filters or check back shortly for new donor postings."
        />
      ) : viewMode === 'map' ? (
        <FoodMap
          height="460px"
          markers={listings.map((item) => ({
            id: item.id,
            latitude: item.latitude,
            longitude: item.longitude,
            title: item.title,
            subtitle: `${item.donorOrg?.name || ''} • ${item.pickupAddress}`,
            meta: `${item.estimatedMeals} meals • Deadline ${new Date(
              item.pickupDeadline
            ).toLocaleTimeString()}`,
          }))}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {listings.map((item) => (
            <Card key={item.id} className="flex flex-col overflow-hidden">
              {item.images?.[0]?.imageUrl ? (
                <img
                  src={item.images[0].imageUrl}
                  alt={item.title}
                  className="h-40 w-full object-cover"
                />
              ) : (
                <div className="flex h-40 items-center justify-center bg-emerald-50 text-emerald-700">
                  <Utensils className="h-10 w-10 opacity-70" />
                </div>
              )}

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <Badge tone="blue">{item.category.replace('_', ' ')}</Badge>
                  <Badge tone="green">{item.estimatedMeals} meals</Badge>
                </div>

                <h2 className="mt-3 text-lg font-semibold text-slate-900">{item.title}</h2>
                <p className="mt-1 text-xs font-medium text-emerald-700">
                  {item.donorOrg?.name} ({item.donorOrg?.type})
                </p>
                {item.description && (
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">{item.description}</p>
                )}

                <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{item.pickupAddress}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>Pickup by: {new Date(item.pickupDeadline).toLocaleString()}</span>
                  </p>
                  <p>
                    <span className="font-medium text-slate-700">Storage:</span>{' '}
                    {item.storageInstructions}
                  </p>
                  {item.allergenInfo && (
                    <p>
                      <span className="font-medium text-slate-700">Allergens:</span>{' '}
                      {item.allergenInfo}
                    </p>
                  )}
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                  {user?.role === 'NGO' && (
                    <Button
                      size="sm"
                      disabled={!verifiedNgoOrg}
                      onClick={() => handleRequestRescue(item.id)}
                      title={
                        verifiedNgoOrg
                          ? 'Submit rescue request'
                          : 'Only verified NGOs can request food'
                      }
                    >
                      {verifiedNgoOrg ? 'Request Rescue' : 'NGO Verification Pending'}
                    </Button>
                  )}
                  {user && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setReportingId((prev) => (prev === item.id ? null : item.id))
                      }
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Report Safety
                    </Button>
                  )}
                </div>

                {reportingId === item.id && (
                  <form
                    onSubmit={(e) => handleReportSubmit(e, item.id)}
                    className="mt-3 space-y-2 border-t border-slate-200 pt-3"
                  >
                    <input
                      type="text"
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder="Describe food safety concern..."
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      required
                    />
                    <Button type="submit" size="sm" variant="danger">
                      Submit Report
                    </Button>
                  </form>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
