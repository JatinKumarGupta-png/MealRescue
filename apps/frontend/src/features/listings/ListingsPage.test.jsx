import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ListingsPage from '../../pages/ListingsPage.jsx';
import { AuthProvider } from '../auth/AuthContext.jsx';
import { ToastProvider } from '../../components/ui/ToastProvider.jsx';
import api from '../../lib/api.js';

vi.mock('../../lib/api.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
  getErrorMessage: (err, fallback) => err?.response?.data?.message || err?.message || fallback,
}));

describe('Phase 7 Listings Discovery UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders available listings from API', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: {
            data: {
              user: {
                id: 'u1',
                name: 'Priya',
                role: 'NGO',
                memberships: [
                  { organization: { id: 'o1', type: 'NGO', verificationStatus: 'VERIFIED' } },
                ],
              },
            },
          },
        });
      }
      if (url === '/listings') {
        return Promise.resolve({
          data: {
            data: {
              listings: [
                {
                  id: 'l1',
                  title: 'Dal Tadka & Jeera Rice',
                  category: 'COOKED_MEALS',
                  estimatedMeals: 75,
                  pickupAddress: 'MANIT Bhopal',
                  pickupDeadline: new Date(Date.now() + 3600_000).toISOString(),
                  storageInstructions: 'Keep in hot case',
                  donorOrg: { name: 'MANIT Central Canteen', type: 'CANTEEN' },
                  images: [],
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
            <ListingsPage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    await waitFor(() =>
      expect(screen.getByText(/Dal Tadka & Jeera Rice/i)).toBeInTheDocument()
    );
    expect(screen.getByRole('button', { name: /Request Rescue/i })).toBeInTheDocument();
  });
});
