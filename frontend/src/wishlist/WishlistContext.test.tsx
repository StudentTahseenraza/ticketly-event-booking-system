import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { wishlistApi } from '../api/endpoints';
import { saveSession } from '../auth/session';
import { makeEvent, USER } from '../test/factories';
import { renderWithProviders } from '../test/utils';
import type { SavedItem } from '../types';
import { useWishlist, WishlistProvider } from './WishlistContext';

vi.mock('../api/endpoints', () => ({ wishlistApi: { list: vi.fn(), add: vi.fn(), remove: vi.fn() } }));

const rock = makeEvent();
const item = (over: Partial<SavedItem> = {}): SavedItem => ({ event: rock, savedAt: 'x', nowAvailable: false, ...over });

function Probe() {
  const { ids, availableCount, toggle } = useWishlist();
  return (
    <div>
      <p>saved: {[...ids].join(',') || 'none'}</p>
      <p>available: {availableCount}</p>
      <button onClick={() => void toggle(rock)}>toggle</button>
    </div>
  );
}
const renderProbe = () =>
  renderWithProviders(
    <WishlistProvider>
      <Probe />
    </WishlistProvider>,
  );

beforeEach(() => {
  saveSession({ token: 't', user: USER });
  vi.mocked(wishlistApi.list).mockReset().mockResolvedValue([]);
  vi.mocked(wishlistApi.add).mockReset().mockResolvedValue(undefined);
  vi.mocked(wishlistApi.remove).mockReset().mockResolvedValue(undefined);
});

describe('WishlistProvider', () => {
  it('loads the saved events and counts the back-in-stock ones', async () => {
    vi.mocked(wishlistApi.list).mockResolvedValue([item({ nowAvailable: true })]);
    renderProbe();

    expect(await screen.findByText('saved: e1')).toBeInTheDocument();
    expect(screen.getByText('available: 1')).toBeInTheDocument();
  });

  it('saves an event that is not saved yet, then reloads', async () => {
    vi.mocked(wishlistApi.list).mockResolvedValueOnce([]).mockResolvedValue([item()]);
    renderProbe();
    await screen.findByText('saved: none');

    await userEvent.click(screen.getByText('toggle'));

    expect(wishlistApi.add).toHaveBeenCalledWith('e1');
    expect(await screen.findByText('saved: e1')).toBeInTheDocument();
  });

  it('removes an event that is already saved', async () => {
    vi.mocked(wishlistApi.list).mockResolvedValueOnce([item()]).mockResolvedValue([]);
    renderProbe();
    await screen.findByText('saved: e1');

    await userEvent.click(screen.getByText('toggle'));

    expect(wishlistApi.remove).toHaveBeenCalledWith('e1');
    await waitFor(() => expect(screen.getByText('saved: none')).toBeInTheDocument());
  });

  it('does not call the API when nobody is logged in', () => {
    localStorage.clear();
    renderProbe();
    expect(wishlistApi.list).not.toHaveBeenCalled();
  });

  it('is a harmless no-op outside a provider', () => {
    renderWithProviders(<Probe />);
    expect(screen.getByText('saved: none')).toBeInTheDocument();
  });
});
