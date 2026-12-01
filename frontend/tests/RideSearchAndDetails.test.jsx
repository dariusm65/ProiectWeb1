import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { ThemeProvider } from '../src/context/ThemeContext.jsx';
import { SearchResultsPage } from '../src/pages/SearchResultsPage.jsx';
import { RideDetailsPage } from '../src/pages/RideDetailsPage.jsx';
import { PublicProfilePage } from '../src/pages/PublicProfilePage.jsx';
import { RouteMap } from '../src/components/RouteMap.jsx';

const SAMPLE_SEARCH_RIDE = {
  ride_id: 42,
  recurring_rule_id: null,
  origin_name: 'Cluj-Napoca',
  destination_name: 'Sibiu',
  departure_time: '2026-12-04T14:30:00.000Z',
  estimated_arrival_time: '2026-12-04T17:15:00.000Z',
  available_seats: 3,
  declared_trip_cost: 152,
  luggage_allowed: true,
  pets_allowed: false,
  smoking_allowed: false,
  women_only: true,
  driver: {
    id: 9,
    full_name: 'Ioana P.',
    has_university_badge: true,
    university_badge_note: 'domain-validated (not identity-verified; mailbox ownership unverified)',
    rating_average: 4.9,
    rating_count: 18,
    seriousness_score: 95,
    has_recent_cancellation_badge: true,
  },
  pickup_stop: {
    id: 101,
    stop_order: 10,
    city_name: 'Cluj-Napoca',
    location_name: 'Campus Hașdeu',
    latitude: 46.77,
    longitude: 23.6,
    distance_from_origin_km: 0,
    estimated_arrival_time: '2026-12-04T14:30:00.000Z',
  },
  dropoff_stop: {
    id: 104,
    stop_order: 40,
    city_name: 'Sibiu',
    location_name: 'Gara Mare',
    latitude: 45.79,
    longitude: 24.15,
    distance_from_origin_km: 168,
    estimated_arrival_time: '2026-12-04T17:15:00.000Z',
  },
  stops: [
    {
      id: 101,
      stop_order: 10,
      city_name: 'Cluj-Napoca',
      location_name: 'Campus Hașdeu',
      latitude: 46.77,
      longitude: 23.6,
      distance_from_origin_km: 0,
      estimated_arrival_time: '2026-12-04T14:30:00.000Z',
    },
    {
      id: 102,
      stop_order: 20,
      city_name: 'Turda',
      location_name: 'Centru Turda',
      latitude: 46.57,
      longitude: 23.78,
      distance_from_origin_km: 32,
      estimated_arrival_time: '2026-12-04T15:05:00.000Z',
    },
    {
      id: 104,
      stop_order: 40,
      city_name: 'Sibiu',
      location_name: 'Gara Mare',
      latitude: 45.79,
      longitude: 24.15,
      distance_from_origin_km: 168,
      estimated_arrival_time: '2026-12-04T17:15:00.000Z',
    },
  ],
  pickup_distance_km: 0.4,
  dropoff_distance_km: 0.3,
  free_seats: 2,
  price_lei: 38,
  segment_price_lei: 38,
};

describe('SearchResultsPage (DS-004), RideDetailsPage (DS-005) & PublicProfilePage (DS-010)', () => {
  it('renders search result cards with driver name, university badge, star rating, seriousness score, 30-day "Anulare recentă" badge, price_lei, and free seats', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ rides: [SAMPLE_SEARCH_RIDE] }),
    });

    render(
      <MemoryRouter initialEntries={['/rides?originLat=46.77&originLng=23.6&destLat=45.79&destLng=24.15&date=2026-12-04&radiusKm=1']}>
        <ThemeProvider>
          <AuthProvider fetchFn={fetchMock}>
            <Routes>
              <Route path="/rides" element={<SearchResultsPage />} />
            </Routes>
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Ioana P.')).toBeInTheDocument();
    });

    const uniBadge = screen.getByText(/Email universitar/i);
    expect(uniBadge).toBeInTheDocument();
    expect(uniBadge).toHaveAttribute(
      'title',
      'Validat pe baza domeniului de email universitar — nu implică verificarea identității',
    );
    expect(screen.getByText(/Anulare recentă/i)).toBeInTheDocument();
    expect(screen.getByText(/95% seriozitate/i)).toBeInTheDocument();
    expect(screen.getByText(/★ 4\.9/i)).toBeInTheDocument();
    expect(screen.getByText(/2 locuri libere/i)).toBeInTheDocument();
    expect(screen.getAllByText(/38/).length).toBeGreaterThan(0);
  });

  it('renders RideDetailsPage (DS-005) stop timeline with per-segment availability, dynamic segment prices, and driver reputation card', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        ride: {
          id: 42,
          driver_id: 9,
          origin_name: 'Cluj-Napoca',
          destination_name: 'Sibiu',
          departure_time: '2026-12-04T16:00:00.000Z',
          estimated_arrival_time: '2026-12-04T19:00:00.000Z',
          available_seats: 2,
          declared_trip_cost: 120,
          luggage_allowed: true,
          pets_allowed: false,
          smoking_allowed: false,
          women_only: false,
          status: 'active',
        },
        stops: [
          {
            id: 1,
            stop_order: 10,
            city_name: 'Cluj-Napoca',
            location_name: 'Gara Cluj',
            latitude: 46.77,
            longitude: 23.6,
            distance_from_origin_km: 0,
            estimated_arrival_time: '2026-12-04T16:00:00.000Z',
          },
          {
            id: 2,
            stop_order: 20,
            city_name: 'Turda',
            location_name: 'Centru Turda',
            latitude: 46.57,
            longitude: 23.78,
            distance_from_origin_km: 32,
            estimated_arrival_time: '2026-12-04T16:35:00.000Z',
          },
          {
            id: 3,
            stop_order: 30,
            city_name: 'Sibiu',
            location_name: 'Gara Sibiu',
            latitude: 45.79,
            longitude: 24.15,
            distance_from_origin_km: 160,
            estimated_arrival_time: '2026-12-04T19:00:00.000Z',
          },
        ],
        segments: [
          { from_stop_id: 1, to_stop_id: 2, distance_km: 32, occupied_seats: 0, free_seats: 2, price_lei: 8 },
          { from_stop_id: 2, to_stop_id: 3, distance_km: 128, occupied_seats: 1, free_seats: 1, price_lei: 32 },
        ],
        driver: {
          id: 9,
          full_name: 'Dana Driver',
          has_university_badge: true,
          university_badge_note: 'domain-validated (not identity-verified; mailbox ownership unverified)',
          rating_average: 4.8,
          rating_count: 14,
          seriousness_score: 100,
          has_recent_cancellation_badge: false,
        },
        passengers: [
          {
            full_name: 'Paul Passenger',
            has_university_badge: true,
            university_badge_note: 'domain-validated',
            pickup_stop_name: 'Centru Turda',
            dropoff_stop_name: 'Gara Sibiu',
          },
        ],
      }),
    });

    render(
      <MemoryRouter initialEntries={['/rides/42']}>
        <ThemeProvider>
          <AuthProvider fetchFn={fetchMock}>
            <Routes>
              <Route path="/rides/:rideId" element={<RideDetailsPage />} />
            </Routes>
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Dana Driver')).toBeInTheDocument();
    });

    expect(screen.getByText(/100% seriozitate/i)).toBeInTheDocument();
    expect(screen.getByText(/8 lei/i)).toBeInTheDocument();
    expect(screen.getByText(/32 lei/i)).toBeInTheDocument();
    expect(screen.getByText('Paul Passenger')).toBeInTheDocument();
  });

  it('renders PublicProfilePage (DS-010) dual reputation and received reviews via GET /api/users/:userId/reviews', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        user: {
          id: 9,
          full_name: 'Dana Driver',
          has_university_badge: true,
          university_badge_note: 'domain-validated (not identity-verified; mailbox ownership unverified)',
          rating_average: 4.8,
          rating_count: 14,
          seriousness_score: 96,
          has_recent_cancellation_badge: true,
          created_at: '2026-11-01T10:00:00.000Z',
        },
        reviews: [
          {
            id: 1,
            ride_id: 42,
            reviewer_id: 12,
            reviewed_user_id: 9,
            rating_stars: 5,
            comment: 'Punctuală la oprirea din Turda!',
            created_at: '2026-11-20T18:00:00.000Z',
            reviewer: {
              id: 12,
              full_name: 'Paul Passenger',
              has_university_badge: true,
              university_badge_note: 'domain-validated',
            },
          },
        ],
      }),
    });

    render(
      <MemoryRouter initialEntries={['/profile/9']}>
        <ThemeProvider>
          <AuthProvider fetchFn={fetchMock}>
            <Routes>
              <Route path="/profile/:userId" element={<PublicProfilePage />} />
            </Routes>
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Dana Driver' })).toBeInTheDocument();
    });

    expect(screen.getByText(/96%/)).toBeInTheDocument();
    expect(screen.getByText(/Anulare recentă/i)).toBeInTheDocument();
    expect(screen.getByText(/Punctuală la oprirea din Turda!/i)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\b(D-\d{3}|DS-\d{3}|C-\d{3}|Q-\d{3}|PATTERN-|Slice \d)\b/);
  });

  it('never renders internal ledger or spec IDs in user-facing UI text across pages', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ rides: [SAMPLE_SEARCH_RIDE] }),
    });

    const { container } = render(
      <MemoryRouter initialEntries={['/rides?originLat=46.77&originLng=23.6&destLat=45.79&destLng=24.15&date=2026-12-04&radiusKm=1']}>
        <ThemeProvider>
          <AuthProvider fetchFn={fetchMock}>
            <Routes>
              <Route path="/rides" element={<SearchResultsPage />} />
            </Routes>
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Ioana P.')).toBeInTheDocument();
    });

    const internalIdPattern = /\b(D-\d{3}|DS-\d{3}|C-\d{3}|Q-\d{3}|PATTERN-|Slice \d)\b/;
    expect(container.textContent).not.toMatch(internalIdPattern);
    expect(document.title).not.toMatch(internalIdPattern);
    const metaDesc = document.querySelector('meta[name="description"]')?.getAttribute('content') || '';
    expect(metaDesc).not.toMatch(internalIdPattern);
  });

  it('hides the map panel and hardcoded Cluj-Napoca → Sibiu fallback when 0 rides are found, showing empty-state actions instead', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ rides: [] }),
    });

    render(
      <MemoryRouter initialEntries={['/rides?originLat=44.43&originLng=26.10&destLat=47.16&destLng=27.58&originLabel=Bucure%C8%99ti&destLabel=Ia%C8%99i&date=2026-12-04&radiusKm=1&womenOnly=true']}>
        <ThemeProvider>
          <AuthProvider fetchFn={fetchMock}>
            <Routes>
              <Route path="/rides" element={<SearchResultsPage />} />
            </Routes>
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Nicio cursă găsită pe acest segment/i })).toBeInTheDocument();
    });
    expect(screen.getByRole('heading', { name: /0 curse disponibile/i })).toBeInTheDocument();

    // Empty-state actions are present
    expect(screen.getByRole('button', { name: /Extinde la 3 km/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Extinde la 5 km/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Resetează filtrele/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Publică o cursă/i })).toHaveAttribute('href', '/publish');

    // No fake fallback map, no "România · Coridor Studențesc", no "Selectează o cursă pentru a vedea opririle"
    expect(screen.queryByLabelText(/Hartă traseu și defalcare cost/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Coridor Studențesc/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Selectează o cursă pentru a vedea opririle/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Alba Iulia/i)).not.toBeInTheDocument();
  });

  it('RouteMap mounts an interactive Leaflet OpenStreetMap container with real stop coordinates and returns null when fewer than 2 valid stops are passed', () => {
    const { container: emptyContainer } = render(
      <RouteMap
        title="Traseu incomplet"
        stops={[{ city_name: 'Sibiu', latitude: 45.79, longitude: 24.15 }]}
      />,
    );
    expect(emptyContainer.firstChild).toBeNull();

    const { container: invalidCoordsContainer } = render(
      <RouteMap
        title="Coordonate invalide"
        stops={[
          { city_name: 'Sibiu', latitude: 'invalid', longitude: 24.15 },
          { city_name: 'Ocna Sibiului', latitude: 45.88, longitude: 'NaN' },
        ]}
      />,
    );
    expect(invalidCoordsContainer.firstChild).toBeNull();

    const { container, unmount } = render(
      <RouteMap
        title="Sibiu → Ocna Sibiului"
        subtitle="16 km · 2 opriri"
        radiusKm={3}
        stops={[
          {
            id: 1,
            city_name: 'Sibiu',
            location_name: 'Gara Sibiu',
            latitude: '45.7983',
            longitude: '24.1456',
          },
          {
            id: 2,
            city_name: 'Ocna Sibiului',
            location_name: 'Salina Ocna Sibiului',
            latitude: 45.8794,
            longitude: 24.0575,
          },
        ]}
      />,
    );

    const mapRegion = screen.getByTestId('leaflet-route-map');
    expect(mapRegion).toBeInTheDocument();
    expect(mapRegion.classList.contains('leaflet-container')).toBe(true);
    expect(screen.getByText(/Hartă OpenStreetMap · Sibiu → Ocna Sibiului/i)).toBeInTheDocument();
    expect(screen.getByText(/2 opriri pe hartă/i)).toBeInTheDocument();
    expect(container.querySelector('.leaflet-pane')).not.toBeNull();

    unmount();
  });

  it('preserves pickupStopId and dropoffStopId query params from SearchResultsPage into RideDetailsPage segment selector', async () => {
    const subSegmentRide = {
      ...SAMPLE_SEARCH_RIDE,
      pickup_stop: SAMPLE_SEARCH_RIDE.stops[1], // id: 102 (Turda)
      dropoff_stop: SAMPLE_SEARCH_RIDE.stops[2], // id: 104 (Sibiu)
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ rides: [subSegmentRide] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          ride: {
            id: 42,
            driver_id: 9,
            origin_name: 'Cluj-Napoca',
            destination_name: 'Sibiu',
            departure_time: '2026-12-04T14:30:00.000Z',
            estimated_arrival_time: '2026-12-04T17:15:00.000Z',
            available_seats: 3,
            declared_trip_cost: 152,
            luggage_allowed: true,
            pets_allowed: false,
            smoking_allowed: false,
            women_only: true,
            status: 'active',
          },
          stops: SAMPLE_SEARCH_RIDE.stops,
          segments: [
            { from_stop_id: 101, to_stop_id: 102, distance_km: 32, occupied_seats: 0, free_seats: 3, price_lei: 7 },
            { from_stop_id: 102, to_stop_id: 104, distance_km: 136, occupied_seats: 1, free_seats: 2, price_lei: 31 },
          ],
          driver: SAMPLE_SEARCH_RIDE.driver,
          passengers: [],
        }),
      });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/rides?originLat=46.57&originLng=23.78&destLat=45.79&destLng=24.15&radiusKm=1']}>
        <ThemeProvider>
          <AuthProvider fetchFn={fetchMock}>
            <Routes>
              <Route path="/rides" element={<SearchResultsPage />} />
              <Route path="/rides/:rideId" element={<RideDetailsPage />} />
            </Routes>
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Ioana P.')).toBeInTheDocument();
    });

    const detailsLink = screen.getByRole('link', { name: /Detalii & Rezervă/i });
    expect(detailsLink).toHaveAttribute(
      'href',
      '/rides/42?pickupStopId=102&dropoffStopId=104',
    );

    await user.click(detailsLink);

    await waitFor(() => {
      expect(screen.getByLabelText(/Oprire de urcare/i)).toHaveValue('102');
    });
    expect(screen.getByLabelText(/Oprire de coborâre/i)).toHaveValue('104');
  });

  it('persists active search criteria in URL search params and restores them when navigating back from RideDetailsPage', async () => {
    let latestLocation = null;
    function LocationObserver() {
      latestLocation = useLocation();
      const nav = useNavigate();
      return (
        <button type="button" onClick={() => nav(-1)}>
          Test Browser Back
        </button>
      );
    }

    const fetchMock = vi.fn().mockImplementation(async (url) => {
      if (url.startsWith('/api/rides/42')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            ride: {
              id: 42,
              driver_id: 9,
              origin_name: 'Cluj-Napoca',
              destination_name: 'Sibiu',
              departure_time: '2026-12-04T14:30:00.000Z',
              estimated_arrival_time: '2026-12-04T17:15:00.000Z',
              available_seats: 3,
              declared_trip_cost: 152,
              luggage_allowed: true,
              pets_allowed: false,
              smoking_allowed: false,
              women_only: false,
              status: 'active',
            },
            stops: SAMPLE_SEARCH_RIDE.stops,
            segments: [
              { from_stop_id: 101, to_stop_id: 102, distance_km: 32, occupied_seats: 0, free_seats: 3, price_lei: 7 },
              { from_stop_id: 102, to_stop_id: 104, distance_km: 136, occupied_seats: 1, free_seats: 2, price_lei: 31 },
            ],
            driver: SAMPLE_SEARCH_RIDE.driver,
            passengers: [],
          }),
        };
      }
      if (url.startsWith('/api/geocoding/search')) {
        return { ok: true, status: 200, json: async () => ({}) };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ rides: [SAMPLE_SEARCH_RIDE] }),
      };
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/rides']}>
        <ThemeProvider>
          <AuthProvider fetchFn={fetchMock}>
            <LocationObserver />
            <Routes>
              <Route path="/rides" element={<SearchResultsPage />} />
              <Route path="/rides/:rideId" element={<RideDetailsPage />} />
            </Routes>
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Ioana P.')).toBeInTheDocument();
    });

    // Change origin, destination, date, and radius, then execute search
    const originInput = screen.getByLabelText(/Plecare \(Origine\)/i);
    const destInput = screen.getByLabelText(/Destinație/i);
    const dateInput = screen.getByLabelText(/Data plecării/i);

    await user.clear(originInput);
    await user.type(originInput, 'Turda');
    await user.clear(destInput);
    await user.type(destInput, 'Alba Iulia');
    await user.type(dateInput, '2026-12-04');
    await user.click(screen.getByRole('button', { name: '3 km' }));
    await user.click(screen.getByRole('button', { name: /Caută curse/i }));

    await waitFor(() => {
      const params = new URLSearchParams(latestLocation?.search || '');
      expect(params.get('originLabel')).toBe('Turda');
      expect(params.get('destLabel')).toBe('Alba Iulia');
      expect(params.get('date')).toBe('2026-12-04');
      expect(params.get('radiusKm')).toBe('3');
      expect(params.get('originLat')).toBe('46.5667');
      expect(params.get('destLat')).toBe('46.0667');
    });

    // Navigate to RideDetailsPage
    await user.click(screen.getByRole('link', { name: /Detalii & Rezervă/i }));
    await waitFor(() => {
      expect(latestLocation?.pathname).toBe('/rides/42');
      expect(screen.getByRole('heading', { name: /Cronologie opriri/i })).toBeInTheDocument();
    });

    // Simulate browser Back -> SearchResultsPage restores Turda -> Alba Iulia, date & 3 km
    await user.click(screen.getByRole('button', { name: 'Test Browser Back' }));
    await waitFor(() => {
      expect(latestLocation?.pathname).toBe('/rides');
      expect(screen.getByLabelText(/Plecare \(Origine\)/i)).toHaveValue('Turda');
    });
    expect(screen.getByLabelText(/Destinație/i)).toHaveValue('Alba Iulia');
    expect(screen.getByLabelText(/Data plecării/i)).toHaveValue('2026-12-04');
    expect(screen.getByRole('button', { name: '3 km' })).toHaveAttribute('aria-pressed', 'true');
  });
});
