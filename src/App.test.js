import { render, screen } from '@testing-library/react';
import App from './App';

test('renders Evana home page', () => {
  render(<App />);
  expect(screen.getByText(/Welcome to Evana/i)).toBeInTheDocument();
  expect(screen.getByText(/How Evana Works/i)).toBeInTheDocument();
});
