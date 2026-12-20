import React, { useState } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
} from '@vis.gl/react-google-maps';
import { Layers, MapPin, RotateCcw, Users, X } from 'lucide-react';
import { WILAYAH_COORDINATES_DICTIONARY } from '../../utils/geocoding';
import { getGoogleMapsApiKey, SwarakuMapsProvider } from '../maps/SwarakuMapsProvider';

interface IllustrativeZone {
  id: string;
  kecamatan: string;
  suara: number;
  status: 'hijau' | 'kuning' | 'merah';
  statusLabel: string;
  tpsTerpantau: string;
  position: { lat: number; lng: number };
}

const PREVIEW_CENTER = WILAYAH_COORDINATES_DICTIONARY['jakarta utara'];

const ILLUSTRATIVE_ZONES: IllustrativeZone[] = [
  {
    id: 'penjaringan',
    kecamatan: 'Kec. Penjaringan',
    suara: 8420,
    status: 'hijau',
    statusLabel: 'Zona Hijau (Kuat)',
    tpsTerpantau: '92% TPS Terisi',
    position: WILAYAH_COORDINATES_DICTIONARY['penjaringan'],
  },
  {
    id: 'tanjung-priok',
    kecamatan: 'Kec. Tanjung Priok',
    suara: 6850,
    status: 'hijau',
    statusLabel: 'Zona Hijau (Kuat)',
    tpsTerpantau: '88% TPS Terisi',
    position: WILAYAH_COORDINATES_DICTIONARY['tanjung priok'],
  },
  {
    id: 'kelapa-gading',
    kecamatan: 'Kec. Kelapa Gading',
    suara: 4190,
    status: 'kuning',
    statusLabel: 'Zona Kuning (Imbang)',
    tpsTerpantau: '74% TPS Terisi',
    position: WILAYAH_COORDINATES_DICTIONARY['kelapa gading'],
  },
  {
    id: 'koja',
    kecamatan: 'Kec. Koja',
    suara: 3640,
    status: 'kuning',
    statusLabel: 'Zona Kuning (Imbang)',
    tpsTerpantau: '69% TPS Terisi',
    position: WILAYAH_COORDINATES_DICTIONARY['koja'],
  },
];

function getZoneTone(status: IllustrativeZone['status']) {
  if (status === 'hijau') {
    return {
      pin: 'bg-emerald-600 text-white border-white',
      card: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      text: 'text-emerald-700',
      badge: 'bg-emerald-100 text-emerald-800',
    };
  }
  if (status === 'kuning') {
    return {
      pin: 'bg-amber-500 text-white border-white',
      card: 'bg-amber-50 border-amber-200 text-amber-900',
      text: 'text-amber-700',
      badge: 'bg-amber-100 text-amber-800',
    };
  }
  return {
    pin: 'bg-rose-600 text-white border-white',
    card: 'bg-rose-50 border-rose-200 text-rose-900',
    text: 'text-rose-700',
    badge: 'bg-rose-100 text-rose-800',
  };
}

export const LandingVoiceMapPreview: React.FC = () => {
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>('penjaringan');
  const [embedZoneId, setEmbedZoneId] = useState<string | null>(null);
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'hybrid'>('roadmap');
  const hasMapsKey = Boolean(getGoogleMapsApiKey());

  const selectedZone =
    ILLUSTRATIVE_ZONES.find((z) => z.id === selectedZoneId) || null;
  const activeEmbedZone =
    ILLUSTRATIVE_ZONES.find((z) => z.id === embedZoneId) || null;

  const embedMapType = mapTypeId === 'roadmap' ? 'm' : 'h';
  const embedSrc = activeEmbedZone
    ? `https://maps.google.com/maps?q=${encodeURIComponent(
        `${activeEmbedZone.kecamatan}, Jakarta Utara, DKI Jakarta`
      )}&ll=${activeEmbedZone.position.lat},${activeEmbedZone.position.lng}&z=14&t=${embedMapType}&hl=id&ie=UTF8&output=embed`
    : `https://maps.google.com/maps?q=${encodeURIComponent(
        'Jakarta Utara, DKI Jakarta'
      )}&ll=${PREVIEW_CENTER.lat},${PREVIEW_CENTER.lng}&z=12&t=${embedMapType}&hl=id&ie=UTF8&output=embed`;

  const fallbackCanvas = (
    <div className="relative w-full h-full bg-slate-100">
      <iframe
        title="Peta Interaktif Sebaran Suara Jakarta Utara"
        src={embedSrc}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="w-full h-full border-0"
      />

      {/* Compact InfoWindow-style overlay when a simulation zone is selected */}
      {activeEmbedZone && (
        <div className="absolute top-2.5 left-2.5 z-10 max-w-[215px] rounded-xl bg-white/95 backdrop-blur-sm border border-slate-200 shadow-lg p-3 text-slate-900 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-teal-700 leading-tight">
                Simulasi Wilayah
              </div>
              <div className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                {activeEmbedZone.kecamatan}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEmbedZoneId(null)}
              aria-label="Tutup detail wilayah"
              className="p-0.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="text-sm font-mono font-black text-slate-900 tabular-nums">
            {activeEmbedZone.suara.toLocaleString('id-ID')} suara
          </div>
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                getZoneTone(activeEmbedZone.status).badge
              }`}
            >
              {activeEmbedZone.statusLabel}
            </span>
          </div>
          <div className="text-[11px] text-slate-500">{activeEmbedZone.tpsTerpantau}</div>
        </div>
      )}
    </div>
  );

  return (
    <div className="sm:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col">
      {/* Top Preview Controls */}
      <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-800 min-w-0">
          <MapPin className="w-4 h-4 text-teal-700 shrink-0" />
          <span className="truncate">Peta Sebaran Suara (Google Maps)</span>
        </div>
        <button
          type="button"
          onClick={() => setMapTypeId((prev) => (prev === 'roadmap' ? 'hybrid' : 'roadmap'))}
          className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
        >
          <Layers className="w-3.5 h-3.5 text-teal-700" />
          <span>{mapTypeId === 'roadmap' ? 'Satelit' : 'Peta'}</span>
        </button>
      </div>

      {/* Explicit Height Google Map Container (CF2) */}
      <div className="relative w-full h-[260px] sm:h-[290px] bg-slate-100">
        <SwarakuMapsProvider fallback={fallbackCanvas}>
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={PREVIEW_CENTER}
            defaultZoom={12}
            mapTypeId={mapTypeId}
            gestureHandling="cooperative"
            disableDefaultUI={false}
            streetViewControl={false}
            mapTypeControl={false}
            fullscreenControl={false}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            className="w-full h-full"
          >
            {ILLUSTRATIVE_ZONES.map((zone) => {
              const tone = getZoneTone(zone.status);
              const isSelected = selectedZoneId === zone.id;
              return (
                <AdvancedMarker
                  key={zone.id}
                  position={zone.position}
                  onClick={() => setSelectedZoneId(zone.id)}
                  zIndex={isSelected ? 40 : 10}
                >
                  <div className="flex flex-col items-center cursor-pointer group">
                    <div
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border-2 shadow-md transition-transform duration-150 ${
                        isSelected ? 'scale-110 ring-4 ring-cyan-300/60' : 'group-hover:scale-105'
                      } ${tone.pin}`}
                    >
                      <Users className="w-3 h-3 shrink-0" />
                      <span className="text-xs font-extrabold font-mono tabular-nums">
                        {zone.suara.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div className="w-2 h-2 rotate-45 -mt-1 bg-slate-800/80" />
                  </div>
                </AdvancedMarker>
              );
            })}

            {selectedZone && (
              <InfoWindow
                position={selectedZone.position}
                onCloseClick={() => setSelectedZoneId(null)}
                pixelOffset={[0, -30]}
              >
                <div className="min-w-[185px] p-1 text-slate-900 space-y-1">
                  <div className="text-xs font-semibold text-teal-700">
                    Simulasi Wilayah (Gambaran)
                  </div>
                  <div className="text-sm font-extrabold text-slate-900">
                    {selectedZone.kecamatan}
                  </div>
                  <div className="text-sm font-mono font-black text-slate-900 tabular-nums">
                    {selectedZone.suara.toLocaleString('id-ID')} suara
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1 text-xs text-slate-600">
                    <span className={`font-bold ${getZoneTone(selectedZone.status).text}`}>
                      {selectedZone.statusLabel}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">{selectedZone.tpsTerpantau}</div>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        </SwarakuMapsProvider>
      </div>

      {/* Interactive 4-District Simulation Selector Bar */}
      <div className="px-3 py-2 bg-white border-t border-slate-200 flex flex-wrap items-center gap-1.5">
        {ILLUSTRATIVE_ZONES.map((zone) => {
          const isActive = hasMapsKey ? selectedZoneId === zone.id : embedZoneId === zone.id;
          const dotClass =
            zone.status === 'hijau'
              ? 'bg-emerald-500'
              : zone.status === 'kuning'
              ? 'bg-amber-500'
              : 'bg-rose-500';
          return (
            <button
              key={zone.id}
              type="button"
              onClick={() => {
                if (hasMapsKey) {
                  setSelectedZoneId(zone.id);
                } else {
                  setEmbedZoneId((prev) => (prev === zone.id ? null : zone.id));
                }
              }}
              className={`px-2 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-teal-50 border-teal-300 text-teal-900'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />
              <span>{zone.kecamatan.replace('Kec. ', '')}</span>
              <span className="font-mono text-slate-500 tabular-nums">
                {zone.suara.toLocaleString('id-ID')}
              </span>
            </button>
          );
        })}
        {embedZoneId && (
          <button
            type="button"
            onClick={() => setEmbedZoneId(null)}
            title="Reset tampilan Jakarta Utara"
            className="ml-auto px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-600 inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Legend Footer */}
      <div className="px-3.5 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-semibold text-emerald-700">Hijau: Kuat</span>
          <span aria-hidden="true">&middot;</span>
          <span className="font-semibold text-amber-700">Kuning: Imbang</span>
          <span aria-hidden="true">&middot;</span>
          <span className="font-semibold text-rose-700">Merah: Prioritas</span>
        </div>
        <span className="text-slate-500 font-medium">Simulasi gambaran saja</span>
      </div>
    </div>
  );
};
