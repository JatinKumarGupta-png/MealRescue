import { useState } from 'react';
import api, { getErrorMessage } from '../../lib/api.js';
import { Alert, Badge, Button, Card } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/ToastProvider.jsx';
import { LocationPickerMap } from '../../components/maps/FoodMap.jsx';

export function OrganizationSetupCard({
  role,
  organization,
  onSaved,
}) {
  const { addToast } = useToast();
  const isNgo = role === 'NGO';

  const [form, setForm] = useState({
    name: organization?.name || '',
    type: organization?.type || (isNgo ? 'NGO' : 'CANTEEN'),
    description: organization?.description || '',
    address: organization?.address || '',
    city: organization?.city || 'Bhopal',
    latitude: organization?.latitude ?? 23.2599,
    longitude: organization?.longitude ?? 77.4126,
    contactPhone: organization?.contactPhone || '',
    capacityMeals: organization?.capacityMeals ?? (isNgo ? 100 : ''),
    isAvailable: organization?.isAvailable ?? true,
  });

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function handleGeocode() {
    if (!form.address.trim()) return;
    try {
      const res = await api.get('/organizations/geocode', {
        params: { q: `${form.address}, ${form.city}` },
      });
      const loc = res.data?.data?.location;
      if (loc) {
        setForm((prev) => ({
          ...prev,
          latitude: loc.latitude,
          longitude: loc.longitude,
        }));
        addToast('Coordinates updated from address');
      }
    } catch (err) {
      addToast(getErrorMessage(err, 'Could not auto-locate address'), 'error');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        ...(organization ? {} : { type: form.type }),
        description: form.description.trim() || undefined,
        address: form.address.trim(),
        city: form.city.trim(),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        contactPhone: form.contactPhone.trim(),
        capacityMeals: isNgo ? Number(form.capacityMeals) : null,
        isAvailable: Boolean(form.isAvailable),
      };

      const res = organization
        ? await api.patch(`/organizations/${organization.id}`, payload)
        : await api.post('/organizations', payload);

      addToast(organization ? 'Organization updated' : 'Organization created');
      onSaved?.(res.data?.data?.organization);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save organization'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDocUpload(e) {
    const file = e.target.files?.[0];
    if (!file || !organization) return;

    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('document', file);
      const res = await api.post(`/organizations/${organization.id}/verification-doc`, formData);
      addToast('Verification document uploaded for Admin review');
      onSaved?.(res.data?.data?.organization);
    } catch (err) {
      setError(getErrorMessage(err, 'Document upload failed'));
    } finally {
      setUploading(false);
    }
  }

  const statusTone =
    organization?.verificationStatus === 'VERIFIED'
      ? 'green'
      : organization?.verificationStatus === 'REJECTED'
      ? 'red'
      : 'amber';

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {organization ? 'Organization Profile' : 'Setup Your Organization'}
          </h2>
          <p className="text-xs text-slate-500">
            Accurate pickup/drop coordinates improve Smart Matching distance accuracy.
          </p>
        </div>
        {organization && <Badge tone={statusTone}>{organization.verificationStatus}</Badge>}
      </div>

      {error && (
        <Alert type="error" className="mt-4">
          {error}
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-700">Organization Name</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            required
          />
        </div>

        {!organization && !isNgo && (
          <div>
            <label className="block text-xs font-medium text-slate-700">Organization Type</label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="CANTEEN">College Canteen</option>
              <option value="RESTAURANT">Restaurant</option>
              <option value="HOSTEL">Hostel Mess</option>
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-700">Contact Phone</label>
          <input
            type="text"
            value={form.contactPhone}
            onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">City</label>
          <input
            type="text"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            required
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700">Street Address</label>
          <div className="mt-1 flex gap-2">
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
            <Button variant="outline" size="sm" onClick={handleGeocode}>
              Locate
            </Button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Latitude</label>
          <input
            type="number"
            step="any"
            value={form.latitude}
            onChange={(e) => setForm({ ...form, latitude: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Longitude</label>
          <input
            type="number"
            step="any"
            value={form.longitude}
            onChange={(e) => setForm({ ...form, longitude: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            required
          />
        </div>

        <div className="sm:col-span-2">
          <LocationPickerMap
            latitude={form.latitude}
            longitude={form.longitude}
            onChange={(lat, lng) => setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))}
          />
        </div>

        {isNgo && (
          <>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Daily Meal Capacity
              </label>
              <input
                type="number"
                min="1"
                value={form.capacityMeals}
                onChange={(e) => setForm({ ...form, capacityMeals: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <div className="flex items-center gap-2 pt-5">
              <input
                id="org-available"
                type="checkbox"
                checked={form.isAvailable}
                onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
              <label htmlFor="org-available" className="text-sm text-slate-700">
                Available to receive food donations
              </label>
            </div>
          </>
        )}

        <div className="sm:col-span-2 flex justify-end">
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : organization ? 'Update Organization' : 'Create Organization'}
          </Button>
        </div>
      </form>

      {isNgo && organization && (
        <div className="mt-6 border-t border-slate-200 pt-4">
          <h3 className="text-sm font-semibold text-slate-800">NGO Verification Document</h3>
          <p className="mt-1 text-xs text-slate-500">
            Upload registration certificate (PDF, JPEG, or PNG, max 5MB). Only VERIFIED NGOs can
            submit rescue requests.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept=".pdf,image/jpeg,image/png"
              onChange={handleDocUpload}
              disabled={uploading}
              className="text-xs text-slate-600"
            />
            {organization.verificationDocUrl && (
              <a
                href={organization.verificationDocUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-medium text-emerald-700 hover:underline"
              >
                View Uploaded Document
              </a>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
