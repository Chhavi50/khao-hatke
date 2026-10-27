"use client";

import { useState } from "react";
import { Navigation, Loader2, X, AlertCircle } from "lucide-react";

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

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser. Using city center reference.");
      return;
    }

    setIsLocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        setLocationError(null);
        onLocationChange({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        setIsLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          setLocationError(
            `Location access was denied. Showing restaurants in ${city} by default.`
          );
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          setLocationError("Location information is currently unavailable.");
        } else if (error.code === error.TIMEOUT) {
          setLocationError("Location request timed out. Please try again.");
        } else {
          setLocationError("Unable to retrieve location.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  };

  const clearLocation = () => {
    onLocationChange(null);
    setLocationError(null);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {userLocation ? (
          <div className="inline-flex items-center gap-2 rounded-xl border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75"></span>
              <span className="relative inline-flex h-2 w-2 rounded-full bg-sky-600"></span>
            </span>
            <span>Near You (Live GPS Active)</span>
            <button
              type="button"
              onClick={clearLocation}
              title="Clear GPS location and return to city reference"
              className="ml-1 rounded-full p-0.5 text-sky-600 hover:bg-sky-200 hover:text-sky-900"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={requestLocation}
            disabled={isLocating}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white/90 px-3 py-1.5 text-xs font-semibold text-ink shadow-sm transition-colors hover:border-curry-500 hover:text-curry-700 disabled:opacity-60"
          >
            {isLocating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-curry-600" />
            ) : (
              <Navigation className="h-3.5 w-3.5 text-curry-600" />
            )}
            <span>{isLocating ? "Acquiring GPS..." : "📍 Use My Location"}</span>
          </button>
        )}
      </div>

      {locationError && (
        <div className="flex items-start justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/80 p-2.5 text-xs text-amber-900">
          <div className="flex items-start gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span>{locationError}</span>
          </div>
          <button
            type="button"
            onClick={() => setLocationError(null)}
            className="text-amber-700 hover:text-amber-900"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  );
}
