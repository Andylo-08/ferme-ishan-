import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import { extractPlusCode } from '../lib/constants';

interface FarmLocationMapProps {
  farmName: string;
  location: string;
  plusCode?: string;
  heightClass?: string;
}

export function FarmLocationMap({
  farmName,
  location,
  plusCode,
  heightClass = 'h-[360px] sm:h-[400px]',
}: FarmLocationMapProps) {
  const activeCode = plusCode || extractPlusCode(location);
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim();

  const embedUrl = apiKey
    ? `https://www.google.com/maps/embed/v1/place?${new URLSearchParams({
        key: apiKey,
        q: activeCode,
        zoom: '16',
        language: 'fr',
        region: 'NE',
        solution_id: 'gmp_mcp_codeassist_v1_aistudio',
      }).toString()}`
    : null;

  const openMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activeCode)}`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(activeCode)}`;

  return (
    <div className="bg-white border border-[#E2E6DF] rounded-xl overflow-hidden">
      <div className={`w-full bg-[#EFF2EC] relative ${heightClass} min-h-[240px]`}>
        {embedUrl ? (
          <iframe
            title={`Localisation de ${farmName} (${activeCode})`}
            src={embedUrl}
            className="w-full h-full border-0"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
            <MapPin className="w-8 h-8 text-[#143D2B] mb-2" strokeWidth={1.6} />
            <p className="font-display text-lg font-semibold text-[#141A16]">{farmName}</p>
            <p className="text-sm font-medium text-[#143D2B] mt-1">{activeCode}</p>
            <p className="text-xs text-[#4A554E] mt-1 max-w-sm">{location}</p>
          </div>
        )}
      </div>

      <div className="px-5 py-4 bg-[#F7F8F6] border-t border-[#E2E6DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#68736C]">Code de localisation Google Maps</p>
          <p className="text-sm font-semibold text-[#141A16]">{activeCode}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#143D2B] text-white text-xs font-medium hover:bg-[#103122] transition-colors whitespace-nowrap"
          >
            <Navigation className="w-3.5 h-3.5" />
            Itinéraire
          </a>
          <a
            href={openMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E6DF] bg-white text-[#141A16] text-xs font-medium hover:bg-[#EFF2EC] transition-colors whitespace-nowrap"
          >
            Ouvrir Google Maps
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
