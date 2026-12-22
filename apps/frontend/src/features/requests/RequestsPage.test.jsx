import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import RequestsPage from '../../pages/RequestsPage.jsx';
import { AuthProvider } from '../auth/AuthContext.jsx';
import { ToastProvider } from '../../components/ui/ToastProvider.jsx';
import api from '../../lib/api.js';

vi.mock('../../lib/api.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
  getErrorMessage: (err, fallback) => err?.response?.data?.message || err?.message || fallback,
}));

describe('Phase 8 Requests & Smart Matching UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders incoming request with match score and Accept/Reject controls for Donor', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'd1', name: 'Rajesh', role: 'DONOR' } } },
        });
      }
      if (url === '/requests') {
        return Promise.resolve({
          data: {
            data: {
              requests: [
                {
                  id: 'r1',
                  status: 'PENDING',
                  matchScore: 88,
                  matchReasons: ['2.3 km away', 'Verified NGO currently available'],
                  listing: {
                    id: 'l1',
                    title: 'Dal Tadka Batch',
                    estimatedMeals: 75,
                    donorOrg: { name: 'MANIT Central Canteen' },
                  },
                  ngoOrg: { id: 'n1', name: 'Bhopal Annadaan Foundation' },
                },
              ],
            },
          },
        });
      }
      if (url === '/users/volunteers/available') {
        return Promise.resolve({ data: { data: { volunteers: [] } } });
      }
      return Promise.resolve({ data: { data: {} } });
    });

    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <RequestsPage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    expect(await screen.findByText(/Match 88\/100/i)).toBeInTheDocument();
    expect(await screen.findByText(/2\.3 km away/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Accept/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reject/i })).toBeInTheDocument();
  });
});
