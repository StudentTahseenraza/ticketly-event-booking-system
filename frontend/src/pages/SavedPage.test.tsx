import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { wishlistApi } from '../api/endpoints';
import { saveSession } from '../auth/session';
import { makeEvent, USER } from '../test/factories';
import { renderWithProviders } from '../test/utils';
import type { SavedItem } from '../types';
import { WishlistProvider } from '../wishlist/WishlistContext';
import { SavedPage } from './SavedPage';

vi.mock('../api/endpoints', () => ({
  wishlistApi: { list: vi.fn(), add: vi.fn(), remove: vi.fn() },
  bookingsApi: { book: vi.fn() },
}));

const item = (over: Partial<SavedItem> = {}): SavedItem => ({ event: makeEvent(), savedAt: 'x', nowAvailable: false, ...over });
const renderSaved = () =>
  renderWithProviders(
    <WishlistProvider>
      <SavedPage />
    </WishlistProvider>,
  );

beforeEach(() => {
  saveSession({ token: 't', user: USER });
  vi.mocked(wishlistApi.list).mockReset().mockResolvedValue([item()]);
  vi.mocked(wishlistApi.remove).mockReset().mockResolvedValue(undefined);
});

describe('SavedPage', () => {
  it('lists saved events', async () => {
    renderSaved();
    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
  });

  it('shows Back in stock on a sold-out event that has seats again', async () => {
    vi.mocked(wishlistApi.list).mockResolvedValue([item({ nowAvailable: true })]);
    renderSaved();
    expect(await screen.findByText('Back in stock!')).toBeInTheDocument();
  });

  it('removes an event with the heart button', async () => {
    vi.mocked(wishlistApi.list).mockResolvedValueOnce([item()]).mockResolvedValue([]);
    renderSaved();

    await userEvent.click(await screen.findByRole('button', { name: 'Remove Rock Night from saved' }));

    expect(wishlistApi.remove).toHaveBeenCalledWith('e1');
    expect(await screen.findByText('Nothing saved yet')).toBeInTheDocument();
  });

  it('shows an empty state with a link to the events', async () => {
    vi.mocked(wishlistApi.list).mockResolvedValue([]);
    renderSaved();

    expect(await screen.findByText('Nothing saved yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse events/i })).toHaveAttribute('href', '/');
  });

  it('opens the description dialog', async () => {
    vi.mocked(wishlistApi.list).mockResolvedValue([item({ event: makeEvent({ description: 'Bring a jacket.' }) })]);
    renderSaved();

    await userEvent.click(await screen.findByRole('button', { name: 'View details for Rock Night' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Bring a jacket.');
  });
});
