import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from './App.jsx';
import { ToastProvider } from './components/ui/ToastProvider.jsx';
import { AuthProvider } from './features/auth/AuthContext.jsx';
import api from './lib/api.js';

vi.mock('./lib/api.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
  getErrorMessage: (err, fallback) => err?.response?.data?.message || err?.message || fallback,
}));

describe('Phase 4/5 Frontend Shell', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockRejectedValue(new Error('Unauthenticated'));
  });

  it('renders MealRescue navigation shell and tagline', async () => {
    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <AppRoutes />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );
    expect(await screen.findByRole('heading', { name: /MealRescue/i })).toBeInTheDocument();
    expect(screen.getByText(/Save Food\. Serve People\. Reduce Waste\./i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Discover Food/i })).toBeInTheDocument();
  });
});
