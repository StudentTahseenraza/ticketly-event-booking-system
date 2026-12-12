import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EMPTY_FILTERS } from '../lib/filters';
import { SearchBar } from './SearchBar';

describe('SearchBar', () => {
  it('submits the typed filters', async () => {
    const onSearch = vi.fn();
    const user = userEvent.setup();
    render(<SearchBar onSearch={onSearch} />);

    await user.type(screen.getByLabelText('Event name'), 'rock');
    await user.selectOptions(screen.getByLabelText('Category'), 'concert');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(onSearch).toHaveBeenCalledWith({ ...EMPTY_FILTERS, name: 'rock', category: 'concert' });
  });

  it('reveals the advanced filters on demand', async () => {
    const onSearch = vi.fn();
    const user = userEvent.setup();
    render(<SearchBar onSearch={onSearch} />);
    expect(screen.queryByLabelText('Venue')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /more filters/i }));
    await user.type(screen.getByLabelText('Venue'), 'hitex');
    await user.type(screen.getByLabelText('Min price'), '100');
    await user.type(screen.getByLabelText('Max price'), '900');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({ venue: 'hitex', minPrice: '100', maxPrice: '900' }));
  });

  it('blocks a contradictory price range and explains why', async () => {
    const onSearch = vi.fn();
    const user = userEvent.setup();
    render(<SearchBar onSearch={onSearch} />);

    await user.click(screen.getByRole('button', { name: /more filters/i }));
    await user.type(screen.getByLabelText('Min price'), '900');
    await user.type(screen.getByLabelText('Max price'), '100');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(screen.getByRole('alert')).toHaveTextContent(/minimum price/i);
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('resets every filter and searches again', async () => {
    const onSearch = vi.fn();
    const user = userEvent.setup();
    render(<SearchBar onSearch={onSearch} />);

    await user.type(screen.getByLabelText('Event name'), 'rock');
    await user.click(screen.getByRole('button', { name: 'Reset' }));

    expect(screen.getByLabelText('Event name')).toHaveValue('');
    expect(onSearch).toHaveBeenLastCalledWith(EMPTY_FILTERS);
  });
});
