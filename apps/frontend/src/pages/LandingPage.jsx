import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, HeartHandshake, ShieldCheck, Truck } from 'lucide-react';
import api from '../lib/api.js';
import { useAuth } from '../features/auth/AuthContext.jsx';
import { roleHomePath } from '../routes/ProtectedRoute.jsx';
import { Card } from '../components/ui/index.jsx';

export default function LandingPage() {
  const { user } = useAuth();
  const [impact, setImpact] = useState(null);

  useEffect(() => {
    api
      .get('/impact/summary')
      .then((res) => setImpact(res.data?.data?.impact || null))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-12 py-6">
      <section className="rounded-2xl bg-gradient-to-br from-emerald-700 via-emerald-800 to-teal-900 px-6 py-12 text-white shadow-lg sm:px-10">
        <div className="max-w-3xl">
          <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            Smart Food Rescue & Distribution
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
            MealRescue
          </h1>
          <p className="mt-3 text-lg text-emerald-100 sm:text-xl">
            Save Food. Serve People. Reduce Waste. Connect surplus edible food from college
            canteens, restaurants, and hostels with verified NGOs and volunteer couriers.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/listings"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-emerald-900 shadow hover:bg-emerald-50"
            >
              Discover Surplus Food
              <ArrowRight className="h-4 w-4" />
            </Link>
            {user ? (
              <Link
                to={roleHomePath(user.role)}
                className="inline-flex items-center rounded-lg border border-white/40 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                Open {user.role} Dashboard
              </Link>
            ) : (
              <Link
                to="/register"
                className="inline-flex items-center rounded-lg border border-white/40 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                Join as Donor, NGO, or Volunteer
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-medium text-slate-500">Meals Rescued (Delivered)</p>
          <p className="mt-1 text-3xl font-bold text-emerald-700">
            {impact ? impact.totalMealsRescued : '—'}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-slate-500">Completed Rescues</p>
          <p className="mt-1 text-3xl font-bold text-emerald-700">
            {impact ? impact.totalRescuesCompleted : '—'}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-slate-500">Verified NGOs</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">
            {impact ? impact.verifiedNgos : '—'}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-slate-500">Available Listings Live</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">
            {impact ? impact.availableListingsCount : '—'}
          </p>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <Card className="p-6">
          <ShieldCheck className="h-8 w-8 text-emerald-600" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            Verified NGOs & Safety Transparency
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Donors record preparation time, storage instructions, and allergens. Admins verify NGO
            documents before rescue claims are unlocked.
          </p>
        </Card>
        <Card className="p-6">
          <HeartHandshake className="h-8 w-8 text-emerald-600" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            Smart Matching & Atomic Claims
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Deterministic scoring ranks NGOs by distance, capacity, and pickup window while
            database transactions prevent double-claims.
          </p>
        </Card>
        <Card className="p-6">
          <Truck className="h-8 w-8 text-emerald-600" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            Last-Mile Volunteer Tracking
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Volunteers receive pickup & delivery details, update real-time status, and drive live
            impact metrics upon delivery.
          </p>
        </Card>
      </section>
    </div>
  );
}
