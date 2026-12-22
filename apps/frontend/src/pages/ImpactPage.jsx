import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../lib/api.js';
import { Alert, Badge, Card, EmptyState, Spinner } from '../components/ui/index.jsx';

export default function ImpactPage() {
  const [impact, setImpact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/impact/summary')
      .then((res) => setImpact(res.data?.data?.impact || null))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load impact analytics')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Calculating real-time rescue impact..." />;
  if (error) return <Alert type="error">{error}</Alert>;
  if (!impact) return <EmptyState title="No impact data available" />;

  const metrics = [
    { label: 'Meals Rescued (Delivered)', value: impact.totalMealsRescued },
    { label: 'Completed Rescues', value: impact.totalRescuesCompleted },
    { label: 'Verified NGOs', value: impact.verifiedNgos },
    { label: 'Active Donors', value: impact.activeDonors },
    { label: 'Available Volunteers', value: impact.activeVolunteers },
    { label: 'Direct KG Rescued', value: `${impact.totalKgDirectlyMeasured} kg` },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Real-Time Impact Analytics</h1>
        <p className="mt-1 text-sm text-slate-600">
          Every number below is aggregated dynamically from verified DELIVERED food rescue records.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {metrics.map((m) => (
          <Card key={m.label} className="p-4">
            <p className="text-xs font-medium text-slate-500">{m.label}</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{m.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-base font-semibold text-slate-900">Rescued Meals by Category</h2>
          {impact.categoryBreakdown?.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              No completed deliveries recorded yet. Complete a pickup to see category metrics!
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {impact.categoryBreakdown.map((cat) => (
                <div key={cat.category} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium text-slate-700">
                    <span>{cat.category.replace('_', ' ')}</span>
                    <span>
                      {cat.mealsRescued} meals ({cat.deliveriesCount} deliveries)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{
                        width: `${Math.min(
                          100,
                          impact.totalMealsRescued > 0
                            ? Math.round((cat.mealsRescued / impact.totalMealsRescued) * 100)
                            : 0
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-base font-semibold text-slate-900">Recent Completed Deliveries</h2>
          {impact.recentDeliveries?.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No delivered rescues yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {impact.recentDeliveries.map((d) => (
                <div key={d.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{d.title}</p>
                    <p className="text-xs text-slate-500">{d.donorOrg?.name}</p>
                  </div>
                  <Badge tone="green">{d.estimatedMeals} meals</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
