import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PickupsPage from '../../pages/PickupsPage.jsx';
import { AuthProvider } from '../auth/AuthContext.jsx';
import { ToastProvider } from '../../components/ui/ToastProvider.jsx';
import api from '../../lib/api.js';

vi.mock('../../lib/api.js', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
  },
  getErrorMessage: (err, fallback) => err?.response?.data?.message || err?.message || fallback,
}));

describe('Phase 9 Pickups Tracking UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows volunteer action buttons and pickup/drop-off addresses', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'v1', name: 'Rohan', role: 'VOLUNTEER' } } },
        });
      }
      if (url === '/pickups') {
        return Promise.resolve({
          data: {
            data: {
              pickups: [
                {
                  id: 'p1',
                  status: 'ASSIGNED',
                  acknowledgedAt: null,
                  listing: {
                    title: 'Lunch Dal & Rice',
                    estimatedMeals: 75,
                    pickupAddress: 'MANIT Canteen, Bhopal',
                    donorOrg: { name: 'MANIT Central Canteen' },
                  },
                  rescueRequest: {
                    ngoOrg: {
                      name: 'Bhopal Annadaan Foundation',
                      address: 'Arera Colony',
                      city: 'Bhopal',
                    },
                  },
                  volunteer: {
                    name: 'Rohan Verma',
                    volunteerProfile: { vehicleType: 'BIKE' },
                  },
                },
              ],
            },
          },
        });
      }
      return Promise.resolve({ data: { data: {} } });
    });

    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <PickupsPage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    expect(await screen.findByText(/Lunch Dal & Rice/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Acknowledge/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Mark Picked Up/i })).toBeInTheDocument();
    expect(screen.getByText(/Bhopal Annadaan Foundation/i)).toBeInTheDocument();
  });
});
