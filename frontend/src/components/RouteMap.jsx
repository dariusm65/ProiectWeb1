import React, { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const PRIMARY_COLOR = '#143D2B';
const PRIMARY_RING_COLOR = '#34A86B';
const INTERMEDIATE_COLOR = '#5E7368';
const SURFACE_COLOR = '#FCF9F4';

/**
 * Interactive Leaflet + OpenStreetMap route map & stop visualizer (DS-004, DS-005, DS-006).
 * Renders real geographic stop coordinates, route polyline, search radius circles (D-017),
 * circle markers with tooltips/popups (avoiding Vite broken default PNG icon imports),
 * automatic fitBounds framing, and optional click-to-reverse-geocode trigger (D-009).
 */
export function RouteMap({
  title = 'Traseu selectat',
  subtitle = '',
  radiusKm = 1,
  stops = [],
  onMapClickCoordinate,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const clickCallbackRef = useRef(onMapClickCoordinate);

  useEffect(() => {
    clickCallbackRef.current = onMapClickCoordinate;
  }, [onMapClickCoordinate]);

  const validStops = useMemo(() => {
    if (!Array.isArray(stops)) return [];
    return stops
      .filter(Boolean)
      .map((s) => ({
        ...s,
        latitude: Number(s.latitude),
        longitude: Number(s.longitude),
      }))
      .filter((s) => Number.isFinite(s.latitude) && Number.isFinite(s.longitude));
  }, [stops]);

  const hasEnoughStops = validStops.length >= 2;

  // Initialize and clean up Leaflet map instance
  useEffect(() => {
    if (!hasEnoughStops || !containerRef.current) {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
      return undefined;
    }

    if (!mapRef.current) {
      const map = L.map(containerRef.current, {
        center: [validStops[0].latitude, validStops[0].longitude],
        zoom: 7,
        zoomControl: true,
        preferCanvas: false,
      });

      const tileLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      });
      tileLayer.on('tileloadstart', (evt) => {
        if (evt?.tile) {
          evt.tile.referrerPolicy = 'strict-origin-when-cross-origin';
        }
      });
      tileLayer.addTo(map);

      const group = L.layerGroup().addTo(map);

      map.on('click', (e) => {
        if (typeof clickCallbackRef.current === 'function' && e?.latlng) {
          clickCallbackRef.current({
            lat: Number(e.latlng.lat.toFixed(5)),
            lng: Number(e.latlng.lng.toFixed(5)),
          });
        }
      });

      mapRef.current = map;
      layerGroupRef.current = group;
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, [hasEnoughStops]);

  // Draw polyline, radius circles (D-017), and stop markers, then fitBounds on stops/radius updates
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || !hasEnoughStops) return;

    group.clearLayers();

    const latLngs = validStops.map((s) => [s.latitude, s.longitude]);
    const radiusMeters = Math.max(0.2, Number(radiusKm) || 1) * 1000;

    // 1. Search radius rings around origin & destination stops (D-017)
    const first = validStops[0];
    const last = validStops[validStops.length - 1];
    const originCircle = L.circle([first.latitude, first.longitude], {
      radius: radiusMeters,
      color: PRIMARY_COLOR,
      weight: 1.5,
      dashArray: '4 4',
      fillColor: PRIMARY_RING_COLOR,
      fillOpacity: 0.14,
      interactive: false,
    }).addTo(group);

    const destCircle = L.circle([last.latitude, last.longitude], {
      radius: radiusMeters,
      color: PRIMARY_COLOR,
      weight: 1.5,
      dashArray: '4 4',
      fillColor: PRIMARY_RING_COLOR,
      fillOpacity: 0.14,
      interactive: false,
    }).addTo(group);

    // 2. Route polyline connecting ordered stops
    L.polyline(latLngs, {
      color: PRIMARY_COLOR,
      weight: 4,
      opacity: 0.92,
      lineJoin: 'round',
    }).addTo(group);

    // 3. Stop circle markers with non-overlapping terminal permanent tooltips and intermediate hover tooltips
    validStops.forEach((s, idx) => {
      const isOrigin = idx === 0;
      const isDestination = idx === validStops.length - 1;
      const isTerminal = isOrigin || isDestination;
      const cityLabel = String(s.city_name || `Oprire #${idx + 1}`);
      const locationLabel = s.location_name ? `${cityLabel} · ${s.location_name}` : cityLabel;

      if (isTerminal) {
        // Outer halo ring for origin/destination
        L.circleMarker([s.latitude, s.longitude], {
          radius: 11,
          color: PRIMARY_RING_COLOR,
          weight: 0,
          fillColor: PRIMARY_RING_COLOR,
          fillOpacity: 0.32,
          interactive: false,
        }).addTo(group);
      }

      const marker = L.circleMarker([s.latitude, s.longitude], {
        radius: isTerminal ? 6.5 : 5,
        color: SURFACE_COLOR,
        weight: 2,
        fillColor: isTerminal ? PRIMARY_COLOR : INTERMEDIATE_COLOR,
        fillOpacity: 1,
      });

      const tooltipDirection = isOrigin ? 'top' : isDestination ? 'bottom' : idx % 2 === 1 ? 'top' : 'bottom';
      const tooltipOffset = tooltipDirection === 'top' ? [0, -8] : [0, 8];

      marker.bindTooltip(cityLabel, {
        permanent: isTerminal,
        direction: tooltipDirection,
        offset: tooltipOffset,
      });
      marker.bindPopup(locationLabel);
      marker.addTo(group);
    });

    // 4. Frame the active route geography (including radius circles) and re-measure container size
    const fitRouteBounds = () => {
      if (!mapRef.current) return;
      try {
        mapRef.current.invalidateSize({ animate: false });
        const bounds = L.latLngBounds(latLngs);
        try {
          const originBounds = originCircle.getBounds?.();
          const destBounds = destCircle.getBounds?.();
          if (originBounds?.isValid?.()) bounds.extend(originBounds);
          if (destBounds?.isValid?.()) bounds.extend(destBounds);
        } catch {
          // ignore circle bounds if map pane hasn't projected yet
        }
        if (bounds.isValid()) {
          mapRef.current.fitBounds(bounds, {
            padding: [40, 40],
            maxZoom: 14,
            animate: false,
          });
        }
      } catch {
        // Safe fallback in headless/jsdom environments where container dimensions are 0
        mapRef.current.setView(latLngs[0], 11, { animate: false });
      }
    };

    fitRouteBounds();
    const rafId =
      typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
        ? window.requestAnimationFrame(() => fitRouteBounds())
        : null;

    return () => {
      if (rafId !== null && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [validStops, radiusKm, hasEnoughStops]);

  if (!hasEnoughStops) {
    return null;
  }

  return (
    <div className="map-card">
      <div className="map-header">
        <span>Hartă OpenStreetMap · {title}</span>
        <span className="tabular" style={{ color: 'var(--color-primary-ink)' }}>
          Rază: {radiusKm} km
        </span>
      </div>

      <div
        ref={containerRef}
        data-testid="leaflet-route-map"
        role="region"
        aria-label={`Hartă interactivă a rutei ${title}`}
        style={{
          position: 'relative',
          height: '320px',
          width: '100%',
          background: 'var(--color-bg)',
          cursor: onMapClickCoordinate ? 'crosshair' : 'grab',
          zIndex: 1,
        }}
      />

      <div
        style={{
          background: 'var(--color-surface)',
          borderTop: '1px solid var(--color-border)',
          padding: '0.6rem var(--space-md)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--space-sm)',
          fontSize: 'var(--font-size-xs)',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <strong>{title}</strong>
          {subtitle && <div style={{ color: 'var(--color-text-muted)' }}>{subtitle}</div>}
        </div>
        <span className="badge badge-uni" title="Traseu afișat pe harta OpenStreetMap">
          {validStops.length} opriri pe hartă
        </span>
      </div>
    </div>
  );
}
