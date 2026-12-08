import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Building2, MapPin } from 'lucide-react';

const MAP_WIDTH = 480;
const MAP_HEIGHT = 520;
const NEELBAD_LOCATION = { lat: 23.20606952, lng: 77.34621577 };
const GOOGLE_MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  'LakshyaCo EduTech, Neelbad, Bhopal, Madhya Pradesh 462044, India'
)}`;

function getIndiaBounds(states) {
  const bounds = [Infinity, Infinity, -Infinity, -Infinity];

  const collectCoordinates = (coordinates) => {
    if (typeof coordinates[0] === 'number') {
      const [longitude, latitude] = coordinates;
      bounds[0] = Math.min(bounds[0], longitude);
      bounds[1] = Math.min(bounds[1], latitude);
      bounds[2] = Math.max(bounds[2], longitude);
      bounds[3] = Math.max(bounds[3], latitude);
      return;
    }

    coordinates.forEach(collectCoordinates);
  };

  states.features.forEach(({ geometry }) => collectCoordinates(geometry.coordinates));
  return bounds;
}

export default function IndiaLocationSection() {
  const mapRef = useRef(null);
  const [shouldLoadMap, setShouldLoadMap] = useState(false);
  const [mapData, setMapData] = useState(null);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    const mapElement = mapRef.current;
    if (!mapElement) return undefined;

    if (!('IntersectionObserver' in window)) {
      setShouldLoadMap(true);
      return undefined;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setShouldLoadMap(true);
        observer.disconnect();
      }
    }, { rootMargin: '200px' });

    observer.observe(mapElement);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!shouldLoadMap || mapData || mapError) return undefined;

    let cancelled = false;
    Promise.all([
      import('vardhan-maps/data'),
      import('vardhan-maps/svg')
    ])
      .then(([{ states }, { featurePaths, fitProjection }]) => {
        if (cancelled) return;
        const projection = fitProjection(getIndiaBounds(states), MAP_WIDTH, MAP_HEIGHT, 24);
        setMapData({
          paths: featurePaths(states.features, projection),
          marker: projection.project(NEELBAD_LOCATION.lng, NEELBAD_LOCATION.lat)
        });
      })
      .catch((error) => {
        console.error('Unable to load India map data', error);
        if (!cancelled) setMapError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [mapData, mapError, shouldLoadMap]);

  return (
    <section className="mb-20" aria-labelledby="find-us-title">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">Our centre</p>
        <h2 id="find-us-title" className="mt-3 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Find Us in India
        </h2>
        <p className="mt-3 text-base leading-7 text-muted-foreground">
          Visit our offline coaching centre and take the next step towards your learning goals.
        </p>
      </div>

      <div className="mx-auto mt-12 grid max-w-7xl items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
        <div ref={mapRef} className="rounded-3xl border border-slate-200 bg-slate-100 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-6">
          {mapData ? (
            <div className="relative mx-auto w-full max-w-[34rem]">
              <svg
                viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
                role="img"
                aria-labelledby="india-map-title"
                className="mx-auto block h-auto w-full"
              >
                <title id="india-map-title">Map of India with Madhya Pradesh highlighted and LakshyaCo EduTech marked in Bhopal</title>
                <g>
                  {mapData.paths.map(({ d, properties }) => {
                    const isMadhyaPradesh = properties.name === 'Madhya Pradesh';

                    return (
                      <path
                        key={properties.code || properties.name}
                        d={d}
                        className={`${isMadhyaPradesh ? 'fill-orange-400 dark:fill-orange-500' : 'fill-slate-300 dark:fill-slate-700'} stroke-slate-50 dark:stroke-slate-900`}
                        strokeWidth="1.5"
                        vectorEffect="non-scaling-stroke"
                      >
                        <title>{properties.name}</title>
                      </path>
                    );
                  })}
                </g>
              </svg>
              <div
                role="img"
                aria-label="LakshyaCo EduTech, Bhopal location marker"
                className="pointer-events-none absolute inset-0 z-10"
              >
                <span
                  className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-orange-700 shadow-md ring-4 ring-orange-500/30 dark:border-slate-950"
                  style={{ left: `${(mapData.marker[0] / MAP_WIDTH) * 100}%`, top: `${(mapData.marker[1] / MAP_HEIGHT) * 100}%` }}
                />
                <span
                  className="absolute flex items-center gap-2 whitespace-nowrap rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-[11px] font-semibold leading-none text-white shadow-lg sm:text-xs"
                  style={{
                    left: `${(mapData.marker[0] / MAP_WIDTH) * 100}%`,
                    top: `${(mapData.marker[1] / MAP_HEIGHT) * 100}%`,
                    transform: 'translate(-48%, calc(-100% - 12px))'
                  }}
                >
                  <span className="h-2 w-2 shrink-0 rounded-full bg-orange-400" />
                  LakshyaCo EduTech – Bhopal
                </span>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[18rem] items-center justify-center text-center text-sm text-muted-foreground" aria-live="polite">
              {mapError ? 'India map preview is unavailable. Use Google Maps to view the location.' : 'Loading India map…'}
            </div>
          )}
          <div className="mx-auto mt-3 flex max-w-[34rem] flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-slate-200 pt-3 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
            <span className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded-sm bg-orange-400" />
              Madhya Pradesh
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded-full border-2 border-white bg-orange-700 shadow-sm ring-2 ring-orange-500/30 dark:border-slate-900" />
              LakshyaCo EduTech
            </span>
          </div>
          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            Map data{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-primary"
            >
              © OpenStreetMap contributors
            </a>
          </p>
        </div>

        <div className="space-y-6 lg:pl-2">
          <p className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-800 dark:border-orange-400/20 dark:bg-orange-400/10 dark:text-orange-300">
            <Building2 className="h-4 w-4" />
            Offline Coaching Centre
          </p>
          <div>
            <h3 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">LakshyaCo EduTech</h3>
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Office address</p>
            <p className="mt-2 flex items-start gap-3 text-lg leading-8 text-foreground/80">
              <MapPin className="mt-1 h-5 w-5 shrink-0 text-primary" />
              <span>Neelbad, Bhopal, Madhya Pradesh 462044, India</span>
            </p>
          </div>
          <a
            href={GOOGLE_MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-secondary px-5 py-3 text-sm font-semibold text-secondary-foreground shadow-sm transition hover:-translate-y-0.5 hover:bg-secondary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            View on Google Maps
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    </section>
  );
}
