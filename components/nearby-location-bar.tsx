"use client";

import { useState } from "react";
import { Navigation, Loader2, X, AlertCircle } from "lucide-react";
import { getCurrentCoordinates } from "@/lib/utils";

interface NearbyLocationBarProps {
  userLocation: { lat: number; lng: number } | null;
  onLocationChange: (coords: { lat: number; lng: number } | null) => void;
  city: string;
}

export function NearbyLocationBar({
  userLocation,
  onLocationChange,
  city,
}: NearbyLocationBarProps) {
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const requestLocation = async () => {
    setIsLocating(true);
    setLocationError(null);

    try {
      const coords = await getCurrentCoordinates({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      });
      setLocationError(null);
      onLocationChange(coords);
    } catch (err: unknown) {
      if (err instanceof Error) {
        const geoErr = err as Error & { code?: number };
        if (geoErr.message === "GEOLOCATION_UNSUPPORTED") {
          setLocationError("Geolocation is not supported by your browser. Using city center reference.");
        } else if (geoErr.code === 1 /* PERMISSION_DENIED */) {
          setLocationError(
            `Location access was denied. Showing restaurants in ${city} by default.`
          );
        } else if (geoErr.code === 2 /* POSITION_UNAVAILABLE */) {
          setLocationError("Location information is currently unavailable.");
        } else if (geoErr.code === 3 /* TIMEOUT */) {
          setLocationError("Location request timed out. Please try again.");
        } else {
          setLocationError(geoErr.message || "Unable to retrieve location.");
        }
      } else {
        setLocationError("Unable to retrieve location.");
      }
    } finally {
      setIsLocating(false);
    }
  };

  const clearLocation = () => {
    onLocationChange(null);
    setLocationError(null);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {userLocation ? (
          <div className="inline-flex items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 shadow-sm backdrop-blur-md">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75"></span>
              <span className="relative inline-flex h-2 w-2 rounded-full bg-sky-500"></span>
            </span>
            <span>Near You (Live GPS Active)</span>
            <button
              type="button"
              onClick={clearLocation}
              title="Clear GPS location and return to city reference"
              className="ml-1 rounded-full p-0.5 text-sky-300 hover:bg-sky-400/20 hover:text-white"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={requestLocation}
            disabled={isLocating}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-ink shadow-sm transition-colors hover:border-chili/40 hover:bg-white/10 hover:text-white disabled:opacity-60"
          >
            {isLocating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-chili" />
            ) : (
              <Navigation className="h-3.5 w-3.5 text-chili" />
            )}
            <span>{isLocating ? "Acquiring GPS..." : "📍 Use My Location"}</span>
          </button>
        )}
      </div>

      {locationError && (
        <div className="flex items-start justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-300 backdrop-blur-md">
          <div className="flex items-start gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
            <span>{locationError}</span>
          </div>
          <button
            type="button"
            onClick={() => setLocationError(null)}
            className="text-amber-400 hover:text-white"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  );
}
