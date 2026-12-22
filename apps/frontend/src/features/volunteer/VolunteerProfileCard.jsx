import { useState } from 'react';
import api, { getErrorMessage } from '../../lib/api.js';
import { Alert, Badge, Button, Card } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/ToastProvider.jsx';

export function VolunteerProfileCard({ profile, onSaved }) {
  const { addToast } = useToast();
  const [form, setForm] = useState({
    vehicleType: profile?.vehicleType || 'BIKE',
    maxCapacityKg: profile?.maxCapacityKg ?? 25,
    isAvailable: profile?.isAvailable ?? true,
    currentLat: profile?.currentLat ?? 23.233,
    currentLng: profile?.currentLng ?? 77.43,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await api.put('/users/volunteer-profile', {
        vehicleType: form.vehicleType,
        maxCapacityKg: Number(form.maxCapacityKg),
        isAvailable: Boolean(form.isAvailable),
        currentLat: Number(form.currentLat),
        currentLng: Number(form.currentLng),
      });
      addToast('Volunteer profile updated');
      onSaved?.(res.data?.data?.profile);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save volunteer profile'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Volunteer Profile & Availability</h2>
        <Badge tone={form.isAvailable ? 'green' : 'slate'}>
          {form.isAvailable ? 'Available' : 'Offline'}
        </Badge>
      </div>

      {error && (
        <Alert type="error" className="mt-3">
          {error}
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-700">Transport Type</label>
          <select
            value={form.vehicleType}
            onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="BIKE">Motorbike</option>
            <option value="SCOOTER">Scooter</option>
            <option value="CAR">Car</option>
            <option value="VAN">Van</option>
            <option value="CYCLE">Bicycle</option>
            <option value="ON_FOOT">On Foot</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Max Capacity (kg)</label>
          <input
            type="number"
            min="1"
            value={form.maxCapacityKg}
            onChange={(e) => setForm({ ...form, maxCapacityKg: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            required
          />
        </div>

        <div className="flex items-center gap-2 sm:col-span-2">
          <input
            id="vol-available"
            type="checkbox"
            checked={form.isAvailable}
            onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600"
          />
          <label htmlFor="vol-available" className="text-sm text-slate-700">
            Currently available for pickup assignments
          </label>
        </div>

        <div className="sm:col-span-2 flex justify-end">
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Volunteer Settings'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
