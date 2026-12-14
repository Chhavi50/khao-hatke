"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import type { Restaurant } from "@/types";
import { formatINR } from "@/lib/utils";

interface RestaurantMapProps {
  restaurants: Restaurant[];
  activeRestaurantId?: string | null;
  onSelectRestaurant?: (id: string) => void;
  userLocation?: { lat: number; lng: number } | null;
  cityCenter?: { lat: number; lng: number };
  className?: string;
}

export function RestaurantMap({
  restaurants,
  activeRestaurantId,
  onSelectRestaurant,
  userLocation,
  cityCenter = { lat: 30.7333, lng: 76.7794 },
  className = "h-[480px] w-full",
}: RestaurantMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const userMarkerRef = useRef<L.Marker | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [cityCenter.lat, cityCenter.lng],
        zoom: 13,
        zoomControl: true,
        scrollWheelZoom: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Center on city change if no user location
  useEffect(() => {
    if (mapInstanceRef.current && !userLocation && cityCenter) {
      mapInstanceRef.current.panTo([cityCenter.lat, cityCenter.lng]);
    }
  }, [cityCenter, userLocation]);

  // Update User Location Marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (userLocation) {
      const userIcon = L.divIcon({
        className: "user-location-pin",
        html: `
          <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 28px; height: 28px;">
            <div style="position: absolute; width: 28px; height: 28px; border-radius: 50%; background: rgba(59, 130, 246, 0.3); animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
            <div style="position: relative; width: 14px; height: 14px; border-radius: 50%; background: #2563eb; border: 2.5px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.3);"></div>
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      if (userMarkerRef.current) {
        userMarkerRef.current.setLatLng([userLocation.lat, userLocation.lng]);
      } else {
        const marker = L.marker([userLocation.lat, userLocation.lng], {
          icon: userIcon,
          zIndexOffset: 1000,
        }).addTo(map);

        marker.bindPopup(`
          <div style="padding: 10px; font-size: 12px; text-align: center;">
            <strong style="color: #1e3a8a; display: block; margin-bottom: 2px;">📍 Your Current Location</strong>
            <span style="color: #64748b;">Nearby restaurants sorted by live distance</span>
          </div>
        `);

        userMarkerRef.current = marker;
      }
    } else if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }
  }, [userLocation]);

  // Update Restaurant Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear existing restaurant markers
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    const validCoordinates: L.LatLngExpression[] = [];

    if (userLocation) {
      validCoordinates.push([userLocation.lat, userLocation.lng]);
    }

    restaurants.forEach((restaurant) => {
      // Strictly require genuine coordinates; never fabricate
      if (!restaurant.coordinates || !Number.isFinite(restaurant.coordinates.lat) || !Number.isFinite(restaurant.coordinates.lng)) {
        return;
      }

      const { lat, lng } = restaurant.coordinates;
      validCoordinates.push([lat, lng]);

      const isGooglePlaces = restaurant.listingSource === "google_places";
      const isSelected = restaurant.id === activeRestaurantId;

      const markerColor = isGooglePlaces ? "#0284c7" : "#ea580c";
      const ringColor = isSelected ? "#dc2626" : "white";
      const markerScale = isSelected ? "transform: scale(1.18); transition: transform 0.2s;" : "";

      const pinIcon = L.divIcon({
        className: "custom-restaurant-pin",
        html: `
          <div style="display: flex; flex-direction: column; align-items: center; cursor: pointer; ${markerScale}">
            <div style="
              background: ${markerColor};
              color: white;
              border-radius: 9999px;
              padding: 4px 8px;
              display: flex;
              align-items: center;
              gap: 4px;
              font-size: 11px;
              font-weight: 700;
              box-shadow: 0 4px 10px rgba(0,0,0,0.25);
              border: 2px solid ${ringColor};
              white-space: nowrap;
            ">
              <span>${isGooglePlaces ? "🌐" : "🍛"}</span>
              <span>${restaurant.name.length > 14 ? restaurant.name.slice(0, 13) + "…" : restaurant.name}</span>
            </div>
            <div style="
              width: 0;
              height: 0;
              border-left: 6px solid transparent;
              border-right: 6px solid transparent;
              border-top: 7px solid ${markerColor};
              margin-top: -1px;
            "></div>
          </div>
        `,
        iconSize: [120, 36],
        iconAnchor: [60, 36],
        popupAnchor: [0, -36],
      });

      const marker = L.marker([lat, lng], { icon: pinIcon }).addTo(map);

      // Popup card content
      const priceForTwoText =
        typeof restaurant.priceForTwo === "number" && restaurant.priceForTwo > 0
          ? `${formatINR(restaurant.priceForTwo)} for two`
          : "Price unlisted";

      const distanceText =
        typeof restaurant.distanceKm === "number" && restaurant.distanceKm > 0
          ? `${restaurant.distanceKm.toFixed(1)} km away`
          : "";

      const provenanceBadgeHtml = isGooglePlaces
        ? `<span style="background: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd; border-radius: 9999px; padding: 2px 7px; font-size: 10px; font-weight: 600;">Google Places • Live</span>`
        : restaurant.listingSource === "verified_manual"
        ? `<span style="background: #dcfce7; color: #166534; border: 1px solid #bbf7d0; border-radius: 9999px; padding: 2px 7px; font-size: 10px; font-weight: 600;">Verified Listing</span>`
        : `<span style="background: #f1f5f9; color: #475569; border: 1px solid #e2e8f0; border-radius: 9999px; padding: 2px 7px; font-size: 10px; font-weight: 600;">Directory Listing</span>`;

      const popupHtml = `
        <div style="width: 240px; padding: 12px; font-family: inherit;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
            <div>
              <h4 style="margin: 0; font-size: 14px; font-weight: 700; color: #0f172a; line-height: 1.2;">
                ${restaurant.name}
              </h4>
              <p style="margin: 2px 0 0 0; font-size: 11px; color: #64748b;">
                ${restaurant.cuisines.slice(0, 2).join(" · ")}
              </p>
            </div>
            <div style="background: #f59e0b; color: white; padding: 1px 5px; border-radius: 6px; font-size: 11px; font-weight: bold; display: flex; align-items: center; gap: 2px;">
              ★ ${restaurant.rating > 0 ? restaurant.rating.toFixed(1) : "—"}
            </div>
          </div>

          <div style="margin-top: 8px; font-size: 11px; color: #64748b; line-height: 1.4;">
            <p style="margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
              📍 ${restaurant.address}
            </p>
            <p style="margin: 2px 0 0 0; font-weight: 500; color: #334155;">
              ${distanceText ? distanceText + " • " : ""}${priceForTwoText}
            </p>
          </div>

          <div style="margin-top: 8px; display: flex; align-items: center; justify-content: space-between; gap: 6px;">
            ${provenanceBadgeHtml}
            <a
              href="/restaurants/${restaurant.slug}"
              style="
                background: #ea580c;
                color: white;
                text-decoration: none;
                border-radius: 8px;
                padding: 4px 8px;
                font-size: 11px;
                font-weight: 600;
                display: inline-block;
              "
            >
              Details &amp; Prices →
            </a>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);

      marker.on("click", () => {
        onSelectRestaurant?.(restaurant.id);
      });

      markersRef.current.set(restaurant.id, marker);
    });

    // Auto-fit bounds if we have multiple valid markers
    if (validCoordinates.length > 1) {
      const bounds = L.latLngBounds(validCoordinates);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    } else if (validCoordinates.length === 1) {
      map.setView(validCoordinates[0], 14);
    }
  }, [restaurants, userLocation, activeRestaurantId, onSelectRestaurant]);

  // Sync active selection from outside (e.g. card hover or click)
  useEffect(() => {
    if (!activeRestaurantId) return;
    const marker = markersRef.current.get(activeRestaurantId);
    if (marker && mapInstanceRef.current) {
      marker.openPopup();
      mapInstanceRef.current.panTo(marker.getLatLng(), { animate: true, duration: 0.5 });
    }
  }, [activeRestaurantId]);

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-line bg-paper-dim ${className}`}>
      <div ref={mapContainerRef} className="h-full w-full" />
    </div>
  );
}
