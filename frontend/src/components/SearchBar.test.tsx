import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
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

  describe('live filtering', () => {
    afterEach(() => vi.useRealTimers());

    it('searches by itself shortly after a filter changes', () => {
      vi.useFakeTimers();
      const onSearch = vi.fn();
      render(<SearchBar onSearch={onSearch} />);

      fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'concert' } });
      expect(onSearch).not.toHaveBeenCalled(); // waits for the user to finish

      act(() => {
        vi.advanceTimersByTime(400);
      });
      expect(onSearch).toHaveBeenCalledTimes(1);
      expect(onSearch).toHaveBeenCalledWith({ ...EMPTY_FILTERS, category: 'concert' });
    });

    it('waits for the last keystroke before searching', () => {
      vi.useFakeTimers();
      const onSearch = vi.fn();
      render(<SearchBar onSearch={onSearch} />);
      const input = screen.getByLabelText('Event name');

      fireEvent.change(input, { target: { value: 'r' } });
      act(() => {
        vi.advanceTimersByTime(200);
      });
      fireEvent.change(input, { target: { value: 'ro' } });
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(onSearch).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(onSearch).toHaveBeenCalledTimes(1);
      expect(onSearch).toHaveBeenCalledWith({ ...EMPTY_FILTERS, name: 'ro' });
    });

    it('does not search automatically while the filters are contradictory', () => {
      vi.useFakeTimers();
      const onSearch = vi.fn();
      render(<SearchBar onSearch={onSearch} />);

      fireEvent.click(screen.getByRole('button', { name: /more filters/i }));
      fireEvent.change(screen.getByLabelText('Min price'), { target: { value: '900' } });
      fireEvent.change(screen.getByLabelText('Max price'), { target: { value: '100' } });
      act(() => {
        vi.advanceTimersByTime(400);
      });

      expect(onSearch).not.toHaveBeenCalled();
      expect(screen.getByRole('alert')).toHaveTextContent(/minimum price/i);
    });

    it('follows filters changed from outside, such as removing a chip, without searching again', () => {
      vi.useFakeTimers();
      const onSearch = vi.fn();
      const { rerender } = render(<SearchBar onSearch={onSearch} value={EMPTY_FILTERS} />);

      rerender(<SearchBar onSearch={onSearch} value={{ ...EMPTY_FILTERS, name: 'jazz' }} />);
      expect(screen.getByLabelText('Event name')).toHaveValue('jazz');

      rerender(<SearchBar onSearch={onSearch} value={EMPTY_FILTERS} />);
      expect(screen.getByLabelText('Event name')).toHaveValue('');

      act(() => {
        vi.advanceTimersByTime(400);
      });
      expect(onSearch).not.toHaveBeenCalled();
    });
  });
});
