import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from './AuthContext.jsx';
import { AppRoutes } from '../../App.jsx';
import { ToastProvider } from '../../components/ui/ToastProvider.jsx';
import api from '../../lib/api.js';

vi.mock('../../lib/api.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
  getErrorMessage: (err, fallback) => err?.response?.data?.message || err?.message || fallback,
}));

function renderWithRouter(initialPath = '/login') {
  return render(
    <ToastProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

describe('Phase 5 Auth UI & Protected Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockRejectedValue(new Error('Unauthenticated'));
  });

  it('validates empty login submission and shows error alert', async () => {
    const user = userEvent.setup();
    renderWithRouter('/login');

    await waitFor(() => expect(screen.getByRole('button', { name: /Sign In/i })).toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/Email and password are required/i);
  });

  it('RegisterPage never offers ADMIN role option', async () => {
    renderWithRouter('/register');

    await waitFor(() => expect(screen.getByLabelText(/Account Role/i)).toBeInTheDocument());
    const options = Array.from(screen.getByLabelText(/Account Role/i).querySelectorAll('option')).map(
      (o) => o.value
    );
    expect(options).toEqual(['DONOR', 'NGO', 'VOLUNTEER']);
    expect(options).not.toContain('ADMIN');
  });

  it('redirects unauthenticated user away from protected /donor route to /login', async () => {
    renderWithRouter('/donor');

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /Sign in to MealRescue/i })).toBeInTheDocument()
    );
  });
});
