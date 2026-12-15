import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  MapPin,
  Users,
  Building2,
  LocateFixed,
  Layers,
  UserCheck,
  Navigation,
  ExternalLink,
  ZoomIn,
  Briefcase,
} from 'lucide-react';
import type { VoterOcrRecord } from '../../types/vore';
import { lookupSmartCoordinates } from '../../utils/geocoding';
import { isRealGpsCoordinate } from '../../services/geolocationTrackerService';
import { normalizeWilayah, resolveVoterProvinsi } from '../../utils/hierarchyAccess';
import {
  SwarakuMapsProvider,
  SwarakuMapsDiagnosticNotice,
} from '../maps/SwarakuMapsProvider';

// ============================================================================
// SWARAKU — PETA SUARA GOOGLE MAPS VIEW (MURNI KONSTITUEN / VOTERS)
// - Zoom-responsive & viewport-aware marker clustering untuk 1.000+ pin warga
// - Pin berdekatan otomatis digabung menjadi klaster angka yang ringan di HP/PC
// - Saat di-zoom in (zoom >= 15), klaster pecah menjadi pin individu sebaran 50-500m
// - Menampilkan badge "DUMMY" jelas untuk data uji coba tanpa menyentuh data asli
// ============================================================================

const INDONESIA_CENTER = { lat: -2.5489, lng: 118.0149 };
const MAX_INDIVIDUAL_PINS_IN_VIEWPORT = 240;

export interface VoterMapCluster {
  key: string;
  provinsi: string;
  kota: string;
  kecamatan: string;
  kelurahan: string;
  lat: number;
  lng: number;
  voters: VoterOcrRecord[];
  isIndividualPin?: boolean;
  clusterLabel?: string;
}

interface MappedVoterPoint {
  voter: VoterOcrRecord;
  provinsi: string;
  kota: string;
  kecamatan: string;
  kelurahan: string;
  lat: number;
  lng: number;
}

interface ViewportBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

interface ZoomTarget {
  lat: number;
  lng: number;
  zoom: number;
  nonce: number;
}

interface PetaSuaraGoogleMapsViewProps {
  voters: VoterOcrRecord[];
  selectedKecamatan?: string;
  selectedKelurahan?: string;
  focusVoter?: VoterOcrRecord | null;
  focusNonce?: number;
  fullBleedMobile?: boolean;
  onSelectCluster?: (cluster: VoterMapCluster) => void;
}

function resolveVoterDisplayCoords(v: VoterOcrRecord): { lat: number; lng: number } | null {
  if (isRealGpsCoordinate(v.lat, v.lng)) {
    return { lat: v.lat!, lng: v.lng! };
  }
  const smart = lookupSmartCoordinates(
    normalizeWilayah(v.kelurahan),
    normalizeWilayah(v.kecamatan),
    normalizeWilayah(v.kabupatenKota)
  );
  if (smart && isRealGpsCoordinate(smart.lat, smart.lng)) {
    return { lat: smart.lat, lng: smart.lng };
  }
  return null;
}

const MapViewportAndCameraSync: React.FC<{
  kelurahanAnchors: VoterMapCluster[];
  focusCoords: { lat: number; lng: number } | null;
  focusNonce: number;
  zoomTarget: ZoomTarget | null;
  fitNonce: number;
  onCameraIdle: (zoom: number, bounds: ViewportBounds | null) => void;
}> = ({ kelurahanAnchors, focusCoords, focusNonce, zoomTarget, fitNonce, onCameraIdle }) => {
  const map = useMap();
  const callbackRef = useRef(onCameraIdle);
  callbackRef.current = onCameraIdle;

  // Listen to native Google Maps 'idle' event for smooth, zero-jank clustering updates
  useEffect(() => {
    if (!map) return;

    const emitCamera = () => {
      const z = map.getZoom();
      const b = map.getBounds();
      let parsedBounds: ViewportBounds | null = null;
      if (b) {
        const ne = b.getNorthEast();
        const sw = b.getSouthWest();
        if (ne && sw) {
          parsedBounds = {
            north: ne.lat(),
            south: sw.lat(),
            east: ne.lng(),
            west: sw.lng(),
          };
        }
      }
      callbackRef.current(typeof z === 'number' ? z : 5, parsedBounds);
    };

    emitCamera();
    const idleListener = map.addListener('idle', emitCamera);
    return () => {
      idleListener.remove();
    };
  }, [map]);

  // Programmatic zoom-in when user clicks "Zoom ke Sebaran Pin" on a cluster
  useEffect(() => {
    if (!map || !zoomTarget) return;
    map.panTo({ lat: zoomTarget.lat, lng: zoomTarget.lng });
    map.setZoom(zoomTarget.zoom);
  }, [map, zoomTarget]);

  // Fit bounds on filter changes, Reset Zoom, or focusVoter selection
  useEffect(() => {
    if (!map) return;
    if (focusCoords) {
      map.panTo(focusCoords);
      map.setZoom(16);
      return;
    }

    if (kelurahanAnchors.length === 0) {
      map.panTo(INDONESIA_CENTER);
      map.setZoom(5);
      return;
    }

    if (kelurahanAnchors.length === 1) {
      map.panTo({ lat: kelurahanAnchors[0].lat, lng: kelurahanAnchors[0].lng });
      map.setZoom(14);
      return;
    }

    const gmaps = (
      window as unknown as {
        google?: {
          maps?: {
            LatLngBounds?: new () => { extend: (pt: { lat: number; lng: number }) => void };
          };
        };
      }
    ).google?.maps;
    if (gmaps?.LatLngBounds) {
      const bounds = new gmaps.LatLngBounds();
      kelurahanAnchors.forEach((c) => bounds.extend({ lat: c.lat, lng: c.lng }));
      map.fitBounds(bounds as Parameters<typeof map.fitBounds>[0], 60);
    }
  }, [map, kelurahanAnchors, focusCoords, focusNonce, fitNonce]);

  return null;
};

export const PetaSuaraGoogleMapsView: React.FC<PetaSuaraGoogleMapsViewProps> = ({
  voters,
  selectedKecamatan,
  selectedKelurahan,
  focusVoter,
  focusNonce = 0,
  fullBleedMobile = false,
  onSelectCluster,
}) => {
  const [activeCluster, setActiveCluster] = useState<VoterMapCluster | null>(null);
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'hybrid'>('roadmap');
  const [fitNonce, setFitNonce] = useState(0);
  const [mapZoom, setMapZoom] = useState<number>(5);
  const [mapBounds, setMapBounds] = useState<ViewportBounds | null>(null);
  const [zoomTarget, setZoomTarget] = useState<ZoomTarget | null>(null);

  const normalizedSelectedKec = normalizeWilayah(selectedKecamatan);
  const normalizedSelectedKel = normalizeWilayah(selectedKelurahan);

  // Precompute all mapped voter coordinates once per voter list update
  const { mappedVoters, unmappedCount } = useMemo(() => {
    const mapped: MappedVoterPoint[] = [];
    let unmapped = 0;

    voters.forEach((v) => {
      const coords = resolveVoterDisplayCoords(v);
      if (!coords) {
        unmapped += 1;
        return;
      }
      const rawProv = resolveVoterProvinsi(v);
      const prov =
        rawProv === 'Lainnya / Belum Diisi'
          ? 'BELUM DIISI'
          : normalizeWilayah(rawProv) || 'BELUM DIISI';
      const kota = normalizeWilayah(v.kabupatenKota) || 'KOTA/KAB. BELUM DIISI';
      const kec = normalizeWilayah(v.kecamatan) || 'KECAMATAN BELUM DIISI';
      const kel = normalizeWilayah(v.kelurahan) || kec;
      mapped.push({
        voter: v,
        provinsi: prov,
        kota,
        kecamatan: kec,
        kelurahan: kel,
        lat: coords.lat,
        lng: coords.lng,
      });
    });

    return { mappedVoters: mapped, unmappedCount: unmapped };
  }, [voters]);

  // Kelurahan-level summary anchors (used for toolbar count & clean fitBounds)
  const kelurahanAnchors = useMemo<VoterMapCluster[]>(() => {
    const grouped = new Map<
      string,
      {
        provinsi: string;
        kota: string;
        kecamatan: string;
        kelurahan: string;
        latSum: number;
        lngSum: number;
        voters: VoterOcrRecord[];
      }
    >();

    mappedVoters.forEach((pt) => {
      const key = `kel|${pt.provinsi}|${pt.kota}|${pt.kecamatan}|${pt.kelurahan}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.voters.push(pt.voter);
        existing.latSum += pt.lat;
        existing.lngSum += pt.lng;
      } else {
        grouped.set(key, {
          provinsi: pt.provinsi,
          kota: pt.kota,
          kecamatan: pt.kecamatan,
          kelurahan: pt.kelurahan,
          latSum: pt.lat,
          lngSum: pt.lng,
          voters: [pt.voter],
        });
      }
    });

    return Array.from(grouped.entries())
      .map(([key, entry]) => ({
        key,
        provinsi: entry.provinsi,
        kota: entry.kota,
        kecamatan: entry.kecamatan,
        kelurahan: entry.kelurahan,
        lat: entry.latSum / entry.voters.length,
        lng: entry.lngSum / entry.voters.length,
        voters: entry.voters,
        clusterLabel: entry.kelurahan,
      }))
      .sort((a, b) => b.voters.length - a.voters.length);
  }, [mappedVoters]);

  // Zoom- & Viewport-Aware Spatial Marker Clustering (keeps 1,000+ pins smooth on mobile & desktop)
  const { displayMarkers, isIndividualMode } = useMemo<{
    displayMarkers: VoterMapCluster[];
    isIndividualMode: boolean;
  }>(() => {
    if (mappedVoters.length === 0) {
      return { displayMarkers: [], isIndividualMode: false };
    }

    // Filter to padded viewport when zoomed in so off-screen markers don't bloat DOM
    let visiblePoints = mappedVoters;
    if (mapBounds && mapZoom >= 10) {
      const latPad = Math.max(0.01, (mapBounds.north - mapBounds.south) * 0.25);
      const lngPad = Math.max(0.01, (mapBounds.east - mapBounds.west) * 0.25);
      const minLat = mapBounds.south - latPad;
      const maxLat = mapBounds.north + latPad;
      const minLng = mapBounds.west - lngPad;
      const maxLng = mapBounds.east + lngPad;
      visiblePoints = mappedVoters.filter(
        (pt) => pt.lat >= minLat && pt.lat <= maxLat && pt.lng >= minLng && pt.lng <= maxLng
      );
    }

    // Mode 1: Individual Voter Pins when zoomed close enough (zoom >= 15) & safe DOM count
    if (
      (mapZoom >= 15 && visiblePoints.length <= MAX_INDIVIDUAL_PINS_IN_VIEWPORT) ||
      mappedVoters.length <= 15
    ) {
      const singlePins: VoterMapCluster[] = visiblePoints.map((pt) => ({
        key: `pin|${pt.voter.id}`,
        provinsi: pt.provinsi,
        kota: pt.kota,
        kecamatan: pt.kecamatan,
        kelurahan: pt.kelurahan,
        lat: pt.lat,
        lng: pt.lng,
        voters: [pt.voter],
        isIndividualPin: true,
        clusterLabel: pt.voter.nama,
      }));
      return { displayMarkers: singlePins, isIndividualMode: true };
    }

    // Mode 2: City/Province-level clustering when zoomed far out (zoom <= 8)
    if (mapZoom <= 8) {
      const byKota = new Map<
        string,
        {
          provinsi: string;
          kota: string;
          kecamatan: string;
          kelurahan: string;
          latSum: number;
          lngSum: number;
          voters: VoterOcrRecord[];
        }
      >();
      mappedVoters.forEach((pt) => {
        const key = `kota|${pt.provinsi}|${pt.kota}`;
        const cur = byKota.get(key);
        if (cur) {
          cur.voters.push(pt.voter);
          cur.latSum += pt.lat;
          cur.lngSum += pt.lng;
        } else {
          byKota.set(key, {
            provinsi: pt.provinsi,
            kota: pt.kota,
            kecamatan: pt.kecamatan,
            kelurahan: pt.kelurahan,
            latSum: pt.lat,
            lngSum: pt.lng,
            voters: [pt.voter],
          });
        }
      });

      return {
        displayMarkers: Array.from(byKota.entries())
          .map(([key, e]) => ({
            key,
            provinsi: e.provinsi,
            kota: e.kota,
            kecamatan: e.kecamatan,
            kelurahan: e.kelurahan,
            lat: e.latSum / e.voters.length,
            lng: e.lngSum / e.voters.length,
            voters: e.voters,
            clusterLabel: e.kota,
          }))
          .sort((a, b) => b.voters.length - a.voters.length),
        isIndividualMode: false,
      };
    }

    // Mode 3: Kelurahan clustering at medium zoom (zoom 9..12)
    if (mapZoom <= 12) {
      return { displayMarkers: kelurahanAnchors, isIndividualMode: false };
    }

    // Mode 4: Spatial grid clustering at neighborhood zoom (zoom 13..14 or very dense zoom 15+)
    const cellDeg =
      mapZoom === 13 ? 0.0085 : mapZoom === 14 ? 0.0038 : mapZoom === 15 ? 0.0016 : 0.0007;
    const grid = new Map<
      string,
      {
        provinsi: string;
        kota: string;
        kecamatan: string;
        kelurahan: string;
        latSum: number;
        lngSum: number;
        voters: VoterOcrRecord[];
      }
    >();

    visiblePoints.forEach((pt) => {
      const gx = Math.floor(pt.lat / cellDeg);
      const gy = Math.floor(pt.lng / cellDeg);
      const key = `grid|${mapZoom}|${gx}|${gy}`;
      const cur = grid.get(key);
      if (cur) {
        cur.voters.push(pt.voter);
        cur.latSum += pt.lat;
        cur.lngSum += pt.lng;
      } else {
        grid.set(key, {
          provinsi: pt.provinsi,
          kota: pt.kota,
          kecamatan: pt.kecamatan,
          kelurahan: pt.kelurahan,
          latSum: pt.lat,
          lngSum: pt.lng,
          voters: [pt.voter],
        });
      }
    });

    const gridMarkers: VoterMapCluster[] = Array.from(grid.entries())
      .map(([key, e]) => ({
        key,
        provinsi: e.provinsi,
        kota: e.kota,
        kecamatan: e.kecamatan,
        kelurahan: e.kelurahan,
        lat: e.latSum / e.voters.length,
        lng: e.lngSum / e.voters.length,
        voters: e.voters,
        isIndividualPin: e.voters.length === 1,
        clusterLabel: e.voters.length === 1 ? e.voters[0].nama : e.kelurahan,
      }))
      .sort((a, b) => b.voters.length - a.voters.length);

    return { displayMarkers: gridMarkers, isIndividualMode: false };
  }, [mappedVoters, kelurahanAnchors, mapZoom, mapBounds]);

  // Jika ada focusVoter dari tabel, arahkan ke koordinat tepat voter tersebut
  const focusCoords = useMemo(() => {
    if (!focusVoter) return null;
    return resolveVoterDisplayCoords(focusVoter);
  }, [focusVoter]);

  // Auto-open InfoWindow untuk focusVoter saat diklik dari tabel/kartu
  useEffect(() => {
    if (!focusVoter) return;
    const coords = resolveVoterDisplayCoords(focusVoter);
    if (!coords) return;
    const rawProv = resolveVoterProvinsi(focusVoter);
    setActiveCluster({
      key: `pin|${focusVoter.id}`,
      provinsi:
        rawProv === 'Lainnya / Belum Diisi'
          ? 'BELUM DIISI'
          : normalizeWilayah(rawProv) || 'BELUM DIISI',
      kota: normalizeWilayah(focusVoter.kabupatenKota) || 'KOTA/KAB. BELUM DIISI',
      kecamatan: normalizeWilayah(focusVoter.kecamatan) || 'KECAMATAN BELUM DIISI',
      kelurahan: normalizeWilayah(focusVoter.kelurahan) || 'BELUM DIISI',
      lat: coords.lat,
      lng: coords.lng,
      voters: [focusVoter],
      isIndividualPin: true,
      clusterLabel: focusVoter.nama,
    });
  }, [focusVoter, focusNonce]);

  // Clear stale InfoWindow if voter list empties
  useEffect(() => {
    if (voters.length === 0) setActiveCluster(null);
  }, [voters.length]);

  const handleZoomIntoCluster = (cluster: VoterMapCluster) => {
    const nextZoom = mapZoom < 10 ? 12 : mapZoom < 13 ? 14 : Math.min(17, mapZoom + 2);
    setZoomTarget({
      lat: cluster.lat,
      lng: cluster.lng,
      zoom: nextZoom,
      nonce: Date.now(),
    });
    if (nextZoom >= 15) {
      setActiveCluster(null);
    }
  };

  return (
    <div
      className={`bg-white overflow-hidden shadow-xs border-slate-200 ${
        fullBleedMobile
          ? '-mx-3 md:mx-0 rounded-none md:rounded-3xl border-y md:border'
          : 'rounded-2xl md:rounded-3xl border'
      }`}
    >
      {/* Map Toolbar */}
      <div className="px-3.5 md:px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1.5 sm:gap-2 text-xs font-extrabold text-slate-900 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <Navigation className="w-4 h-4 text-blue-600 shrink-0" />
            <span className="leading-snug">
              Sebaran Suara Konstituen ({voters.length.toLocaleString('id-ID')} Voter di{' '}
              {kelurahanAnchors.length} Kelurahan)
            </span>
          </div>
          <span
            className={`self-start sm:self-auto px-2 py-0.5 rounded-md text-[10px] font-bold border whitespace-nowrap ${
              isIndividualMode
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-blue-50 text-blue-800 border-blue-200'
            }`}
          >
            {isIndividualMode
              ? `Pin Individu (${displayMarkers.length} tampil)`
              : `Klaster Cerdas (${displayMarkers.length} grup · Zoom ${Math.round(mapZoom)})`}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMapTypeId((prev) => (prev === 'roadmap' ? 'hybrid' : 'roadmap'))}
            className="flex-1 md:flex-none justify-center min-h-[38px] md:min-h-0 px-3 md:px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>{mapTypeId === 'roadmap' ? 'Mode Satelit' : 'Mode Peta'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveCluster(null);
              setZoomTarget(null);
              setFitNonce((n) => n + 1);
            }}
            className="flex-1 md:flex-none justify-center min-h-[38px] md:min-h-0 px-3 md:px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <LocateFixed className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span>Reset Zoom</span>
          </button>
        </div>
      </div>

      {/* Google Map Canvas */}
      <div className="relative w-full min-h-[380px] h-[52vh] max-h-[520px] md:h-[440px] md:max-h-none bg-slate-100">
        <SwarakuMapsProvider
          fallback={
            <div className="h-full w-full p-4 sm:p-6 overflow-y-auto flex flex-col justify-center bg-slate-50">
              <SwarakuMapsDiagnosticNotice
                title="Peta Suara Google Maps dialihkan ke Mode Rekapitulasi"
                subtitle="Rekapitulasi Kecamatan dinamis dan daftar konstituen tetap aktif di bawah."
              />
            </div>
          }
        >
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={INDONESIA_CENTER}
            defaultZoom={5}
            mapTypeId={mapTypeId}
            gestureHandling="greedy"
            disableDefaultUI={false}
            streetViewControl={false}
            mapTypeControl={false}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            className="w-full h-full"
          >
            <MapViewportAndCameraSync
              kelurahanAnchors={kelurahanAnchors}
              focusCoords={focusCoords}
              focusNonce={focusNonce}
              zoomTarget={zoomTarget}
              fitNonce={fitNonce}
              onCameraIdle={(zoom, bounds) => {
                setMapZoom(zoom);
                setMapBounds(bounds);
              }}
            />

            {displayMarkers.map((cluster) => {
              const count = cluster.voters.length;
              const isSingle = cluster.isIndividualPin || count === 1;
              const singleVoter = isSingle ? cluster.voters[0] : null;
              const isSelected =
                activeCluster?.key === cluster.key ||
                (!isSingle &&
                  Boolean(normalizedSelectedKel) &&
                  cluster.kelurahan === normalizedSelectedKel) ||
                (!isSingle &&
                  Boolean(normalizedSelectedKec) &&
                  !normalizedSelectedKel &&
                  cluster.kecamatan === normalizedSelectedKec);

              if (isSingle && singleVoter) {
                const isDummyPin = singleVoter.isDummy === true;
                return (
                  <AdvancedMarker
                    key={cluster.key}
                    position={{ lat: cluster.lat, lng: cluster.lng }}
                    onClick={() => {
                      setActiveCluster(cluster);
                      onSelectCluster?.(cluster);
                    }}
                    zIndex={isSelected ? 60 : 20}
                  >
                    <div
                      title={`${singleVoter.nama}${isDummyPin ? ' [DUMMY]' : ''}`}
                      className={`w-6 h-6 rounded-full border-2 border-white shadow-md flex items-center justify-center cursor-pointer transition-transform ${
                        isSelected ? 'scale-125 ring-4 ring-blue-300/70' : 'hover:scale-115'
                      } ${isDummyPin ? 'bg-amber-500 text-white' : 'bg-blue-600 text-white'}`}
                    >
                      <MapPin className="w-3.5 h-3.5" />
                    </div>
                  </AdvancedMarker>
                );
              }

              const pinTone =
                count >= 100
                  ? 'bg-emerald-600 border-white text-white'
                  : count >= 20
                  ? 'bg-blue-600 border-white text-white'
                  : 'bg-cyan-600 border-white text-white';

              return (
                <AdvancedMarker
                  key={cluster.key}
                  position={{ lat: cluster.lat, lng: cluster.lng }}
                  onClick={() => {
                    setActiveCluster(cluster);
                    onSelectCluster?.(cluster);
                  }}
                  zIndex={isSelected ? 50 : Math.min(45, count)}
                >
                  <div className="flex flex-col items-center cursor-pointer group">
                    <div
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border-2 shadow-md transition-transform ${
                        isSelected ? 'scale-110 ring-4 ring-blue-300/60' : 'group-hover:scale-105'
                      } ${pinTone}`}
                    >
                      <Users className="w-3.5 h-3.5 shrink-0" />
                      <span className="text-[11px] font-black tabular-nums">
                        {count.toLocaleString('id-ID')}
                      </span>
                      {cluster.clusterLabel && (
                        <span className="text-[10px] font-bold max-w-[100px] truncate hidden sm:inline">
                          {cluster.clusterLabel}
                        </span>
                      )}
                    </div>
                    <div className="w-2.5 h-2.5 rotate-45 -mt-1.5 bg-slate-800/80" />
                  </div>
                </AdvancedMarker>
              );
            })}

            {activeCluster && (
              <InfoWindow
                position={{ lat: activeCluster.lat, lng: activeCluster.lng }}
                onCloseClick={() => setActiveCluster(null)}
                pixelOffset={[0, -28]}
              >
                {activeCluster.voters.length === 1 ? (
                  (() => {
                    const v = activeCluster.voters[0];
                    return (
                      <div className="min-w-[230px] max-w-[285px] p-1 text-slate-900 space-y-2">
                        <div className="border-b border-slate-100 pb-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wide">
                              Titik Konstituen
                            </span>
                            {v.isDummy && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 text-[9px] font-black uppercase">
                                DUMMY
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-black text-slate-900 mt-0.5">{v.nama}</p>
                          <p className="text-[11px] font-mono text-slate-500">
                            {v.nikMasked || v.nik}
                          </p>
                        </div>

                        <div className="space-y-1 text-[11px] text-slate-700">
                          {v.pekerjaan && (
                            <p className="flex items-center gap-1.5">
                              <Briefcase className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="font-semibold">{v.pekerjaan}</span>
                            </p>
                          )}
                          <p className="flex items-center gap-1.5">
                            <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>
                              Kel. {activeCluster.kelurahan}, Kec. {activeCluster.kecamatan},{' '}
                              {activeCluster.kota}
                            </span>
                          </p>
                          <p className="flex items-center gap-1.5">
                            <UserCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span className="font-semibold truncate">
                              Penginput: {v.diinputOlehNama || v.terdaftarOleh || '-'}
                            </span>
                          </p>
                        </div>

                        <a
                          href={`https://www.google.com/maps?q=${activeCluster.lat},${activeCluster.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full py-1.5 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Buka Lokasi di Google Maps</span>
                        </a>
                      </div>
                    );
                  })()
                ) : (
                  <div className="min-w-[240px] max-w-[295px] p-1 text-slate-900 space-y-2.5">
                    <div className="border-b border-slate-100 pb-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wide">
                          Klaster Konstituen
                        </span>
                        <div className="flex items-center gap-1">
                          {activeCluster.voters.some((v) => v.isDummy) && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 text-[9px] font-black uppercase">
                              DUMMY
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black">
                            {activeCluster.voters.length.toLocaleString('id-ID')} Voter
                          </span>
                        </div>
                      </div>
                      <p className="text-sm font-black text-slate-900 mt-0.5">
                        {mapZoom <= 8
                          ? activeCluster.kota
                          : `Kel. ${activeCluster.kelurahan}`}
                      </p>
                      <p className="text-[11px] text-slate-600 flex items-center gap-1 mt-0.5">
                        <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>
                          {mapZoom <= 8
                            ? activeCluster.provinsi
                            : `Kec. ${activeCluster.kecamatan}, ${activeCluster.kota}`}
                        </span>
                      </p>
                    </div>

                    {/* Tombol Zoom-In untuk memecah klaster menjadi pin individu */}
                    <button
                      type="button"
                      onClick={() => handleZoomIntoCluster(activeCluster)}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                      <span>Perbesar Klaster &amp; Lihat Sebaran Pin</span>
                    </button>

                    {/* Daftar Ringkas Voter di Klaster Ini */}
                    <div className="max-h-[145px] overflow-y-auto space-y-1.5 pr-1">
                      {activeCluster.voters.slice(0, 8).map((v) => (
                        <div
                          key={v.id}
                          className="p-2 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px]"
                        >
                          <div className="flex items-center gap-1.5">
                            <p className="font-bold text-slate-900 truncate">{v.nama}</p>
                            {v.isDummy && (
                              <span className="px-1 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 text-[8px] font-black uppercase shrink-0">
                                DUMMY
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 font-mono">{v.nikMasked}</p>
                          <p className="text-[10px] text-slate-600 flex items-center gap-1 mt-0.5">
                            <UserCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span className="truncate font-semibold">
                              Penginput: {v.diinputOlehNama || v.terdaftarOleh || '-'}
                            </span>
                          </p>
                          <p className="text-[10px] text-cyan-800 truncate mt-0.5">
                            Wilayah:{' '}
                            {[v.kabupatenKota, v.kecamatan, v.kelurahan]
                              .map((p) => normalizeWilayah(p))
                              .filter((p) => p && p !== '-')
                              .join(' / ') || '-'}
                          </p>
                        </div>
                      ))}
                      {activeCluster.voters.length > 8 && (
                        <p className="text-[10px] text-center text-slate-500 font-semibold">
                          +{(activeCluster.voters.length - 8).toLocaleString('id-ID')} konstituen
                          lainnya di klaster ini
                        </p>
                      )}
                    </div>

                    <a
                      href={`https://www.google.com/maps?q=${activeCluster.lat},${activeCluster.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-1.5 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Buka Lokasi di Google Maps</span>
                    </a>
                  </div>
                )}
              </InfoWindow>
            )}
          </GoogleMap>
        </SwarakuMapsProvider>

        {voters.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 bg-white/60 backdrop-blur-[1px]">
            <div className="bg-white border border-slate-200 rounded-2xl px-5 py-4 shadow-md text-center max-w-sm space-y-1">
              <MapPin className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-sm font-extrabold text-slate-900">Belum Ada Data Konstituen</p>
              <p className="text-xs text-slate-600">
                Peta Suara menampilkan data konstituen/voter yang diinput oleh tim lapangan sesuai
                cakupan wilayah Anda.
              </p>
            </div>
          </div>
        )}
      </div>

      {unmappedCount > 0 && (
        <div className="px-4 py-2 bg-amber-50 border-t border-amber-200 text-[11px] text-amber-800 font-medium">
          Catatan: {unmappedCount} data konstituen belum memiliki koordinat wilayah presisi, namun
          tetap terhitung dalam rekapitulasi administratif dan daftar di bawah.
        </div>
      )}
    </div>
  );
};
