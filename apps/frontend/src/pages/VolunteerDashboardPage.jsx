import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../lib/api.js';
import { Alert, Card, Spinner } from '../components/ui/index.jsx';
import { VolunteerProfileCard } from '../features/volunteer/VolunteerProfileCard.jsx';
import PickupsPage from './PickupsPage.jsx';

export default function VolunteerDashboardPage() {
  const [profile, setProfile] = useState(null);
  const [impact, setImpact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [profRes, impactRes] = await Promise.all([
        api.get('/users/volunteer-profile'),
        api.get('/impact/my'),
      ]);
      setProfile(profRes.data?.data?.profile || null);
      setImpact(impactRes.data?.data?.impact || null);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load volunteer workspace'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <Spinner label="Loading volunteer workspace..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Volunteer Courier Dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">
          Set your vehicle capacity, toggle availability, and complete assigned food pickups.
        </p>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {impact && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card className="p-4">
            <p className="text-xs text-slate-500">Meals Delivered</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{impact.mealsRescued || 0}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">Completed Deliveries</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {impact.completedDeliveries || 0}
            </p>
          </Card>
        </div>
      )}

      <VolunteerProfileCard profile={profile} onSaved={(p) => setProfile(p)} />
      <PickupsPage />
    </div>
  );
}
