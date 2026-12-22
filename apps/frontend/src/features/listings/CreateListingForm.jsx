import { useState } from 'react';
import api, { getErrorMessage } from '../../lib/api.js';
import { Alert, Button, Card } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/ToastProvider.jsx';
import { LocationPickerMap } from '../../components/maps/FoodMap.jsx';

function toLocalDateTimeInput(date) {
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function CreateListingForm({ organization, onCreated }) {
  const { addToast } = useToast();

  const defaultDeadline = toLocalDateTimeInput(new Date(Date.now() + 4 * 60 * 60 * 1000));
  const defaultPrepared = toLocalDateTimeInput(new Date());

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'COOKED_MEALS',
    quantity: 10,
    unit: 'KG',
    estimatedMeals: 30,
    preparedAt: defaultPrepared,
    pickupDeadline: defaultDeadline,
    storageInstructions: 'Keep in clean covered food-grade containers',
    allergenInfo: '',
    donorConfirmedSafety: false,
    pickupAddress: organization?.address || '',
    latitude: organization?.latitude ?? 23.2167,
    longitude: organization?.longitude ?? 77.4086,
  });
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.donorConfirmedSafety) {
      setError('You must confirm food handling and storage information before publishing.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      if (organization?.id) fd.append('donorOrgId', organization.id);
      fd.append('title', form.title.trim());
      if (form.description.trim()) fd.append('description', form.description.trim());
      fd.append('category', form.category);
      fd.append('quantity', String(form.quantity));
      fd.append('unit', form.unit);
      fd.append('estimatedMeals', String(form.estimatedMeals));
      fd.append('preparedAt', new Date(form.preparedAt).toISOString());
      fd.append('pickupDeadline', new Date(form.pickupDeadline).toISOString());
      fd.append('storageInstructions', form.storageInstructions.trim());
      if (form.allergenInfo.trim()) fd.append('allergenInfo', form.allergenInfo.trim());
      fd.append('donorConfirmedSafety', String(form.donorConfirmedSafety));
      fd.append('pickupAddress', form.pickupAddress.trim());
      fd.append('latitude', String(form.latitude));
      fd.append('longitude', String(form.longitude));

      for (const file of files) {
        fd.append('images', file);
      }

      const res = await api.post('/listings', fd);
      addToast('Food listing published!');
      setForm((prev) => ({
        ...prev,
        title: '',
        description: '',
        allergenInfo: '',
        donorConfirmedSafety: false,
      }));
      setFiles([]);
      onCreated?.(res.data?.data?.listing);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to publish food listing'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="p-6">
      <h2 className="text-lg font-semibold text-slate-900">Publish Surplus Food Listing</h2>
      <p className="mt-1 text-xs text-slate-500">
        Provide accurate preparation time, storage instructions, allergen details, and pickup deadline.
      </p>

      {error && (
        <Alert type="error" className="mt-4">
          {error}
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="listing-title" className="block text-xs font-medium text-slate-700">
            Food Title
          </label>
          <input
            id="listing-title"
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., Fresh Dal Tadka, Jeera Rice & Rotis"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            required
          />
        </div>

        <div>
          <label htmlFor="listing-category" className="block text-xs font-medium text-slate-700">
            Category
          </label>
          <select
            id="listing-category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="COOKED_MEALS">Cooked Meals</option>
            <option value="PACKAGED">Packaged</option>
            <option value="BAKERY">Bakery</option>
            <option value="PRODUCE">Fresh Produce</option>
            <option value="BEVERAGES">Beverages</option>
            <option value="OTHER">Other</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="listing-quantity" className="block text-xs font-medium text-slate-700">
              Quantity
            </label>
            <input
              id="listing-quantity"
              type="number"
              min="0.1"
              step="any"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label htmlFor="listing-unit" className="block text-xs font-medium text-slate-700">
              Unit
            </label>
            <select
              id="listing-unit"
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="KG">KG</option>
              <option value="TRAYS">Trays</option>
              <option value="BOXES">Boxes</option>
              <option value="PORTIONS">Portions</option>
              <option value="LITERS">Liters</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="listing-meals" className="block text-xs font-medium text-slate-700">
            Estimated Meals
          </label>
          <input
            id="listing-meals"
            type="number"
            min="1"
            value={form.estimatedMeals}
            onChange={(e) => setForm({ ...form, estimatedMeals: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            required
          />
        </div>

        <div>
          <label htmlFor="listing-allergens" className="block text-xs font-medium text-slate-700">
            Allergen Info (optional)
          </label>
          <input
            id="listing-allergens"
            type="text"
            value={form.allergenInfo}
            onChange={(e) => setForm({ ...form, allergenInfo: e.target.value })}
            placeholder="e.g., Dairy, wheat gluten, peanuts"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="listing-prepared" className="block text-xs font-medium text-slate-700">
            Prepared At
          </label>
          <input
            id="listing-prepared"
            type="datetime-local"
            value={form.preparedAt}
            onChange={(e) => setForm({ ...form, preparedAt: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            required
          />
        </div>

        <div>
          <label htmlFor="listing-deadline" className="block text-xs font-medium text-slate-700">
            Pickup Deadline
          </label>
          <input
            id="listing-deadline"
            type="datetime-local"
            value={form.pickupDeadline}
            onChange={(e) => setForm({ ...form, pickupDeadline: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            required
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="listing-storage" className="block text-xs font-medium text-slate-700">
            Storage & Handling Instructions
          </label>
          <input
            id="listing-storage"
            type="text"
            value={form.storageInstructions}
            onChange={(e) => setForm({ ...form, storageInstructions: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            required
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="listing-address" className="block text-xs font-medium text-slate-700">
            Pickup Address
          </label>
          <input
            id="listing-address"
            type="text"
            value={form.pickupAddress}
            onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            required
          />
        </div>

        <div className="sm:col-span-2">
          <LocationPickerMap
            height="200px"
            latitude={form.latitude}
            longitude={form.longitude}
            onChange={(lat, lng) => setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="listing-images" className="block text-xs font-medium text-slate-700">
            Food Images (JPEG/PNG/WEBP, max 5 files, 5MB each)
          </label>
          <input
            id="listing-images"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 5))}
            className="mt-1 text-xs text-slate-600"
          />
        </div>

        <div className="sm:col-span-2 flex items-start gap-2 rounded-lg bg-amber-50 p-3">
          <input
            id="donor-safety-confirm"
            type="checkbox"
            checked={form.donorConfirmedSafety}
            onChange={(e) => setForm({ ...form, donorConfirmedSafety: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600"
          />
          <label htmlFor="donor-safety-confirm" className="text-xs text-amber-900">
            I confirm that the preparation time, storage instructions, and allergen information
            entered above are accurate to the best of my knowledge.
          </label>
        </div>

        <div className="sm:col-span-2 flex justify-end">
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Publishing...' : 'Publish Food Listing'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
