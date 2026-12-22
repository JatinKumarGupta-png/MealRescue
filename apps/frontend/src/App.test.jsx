import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App.jsx';

describe('Baseline App Render', () => {
  it('renders MealRescue heading and tagline', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /MealRescue/i })).toBeInTheDocument();
    expect(screen.getByText(/Save Food\. Serve People\. Reduce Waste\./i)).toBeInTheDocument();
  });
});
