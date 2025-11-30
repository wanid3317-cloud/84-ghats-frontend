import React, { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.markercluster/dist/leaflet.markercluster.css';
import 'leaflet.markercluster';

// Type declarations for leaflet.markercluster
declare global {
  namespace L {
    function markerClusterGroup(options?: any): any;
  }
}

interface MarkerClusteringProps {
  ghats: any[];
  onGhatSelect: (ghat: any) => void;
  getVisitedStatus: (ghatId: number) => boolean;
  selectedGhat: any;
}

export function MarkerClustering({ ghats, onGhatSelect, getVisitedStatus, selectedGhat }: MarkerClusteringProps) {
  const map = useMap();
  const clusterGroupRef = useRef<any>(null);

  useEffect(() => {
    if (!map) return;

    // Create cluster group if it doesn't exist
    if (!clusterGroupRef.current) {
      clusterGroupRef.current = L.markerClusterGroup({
        chunkedLoading: true,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: true,
        zoomToBoundsOnClick: true,
        maxClusterRadius: 50,
        disableClusteringAtZoom: 16,
      });

      map.addLayer(clusterGroupRef.current);
    }

    const clusterGroup = clusterGroupRef.current;

    // Clear existing markers
    clusterGroup.clearLayers();

    // Add new markers
    ghats.forEach((ghat) => {
      if (ghat.latitude === undefined || ghat.longitude === undefined) return;

      const isVisited = getVisitedStatus(ghat.id);
      const isSelected = selectedGhat?.id === ghat.id;

      // Create custom icon
      const color = isSelected ? "#ff6b6b" : isVisited ? "#4ade80" : "#fbbf24";
      const icon = L.divIcon({
        html: `
          <div class="relative">
            <div class="w-8 h-8 rounded-full border-2 border-white shadow-lg flex items-center justify-center" style="background-color: ${color}">
              <svg class="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd"></path>
              </svg>
            </div>
            ${isSelected
              ? '<div class="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-white rounded-full animate-pulse"></div>'
              : ""
            }
          </div>
        `,
        className: "custom-marker",
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -32],
      });

      const marker = L.marker([ghat.latitude, ghat.longitude], { icon });

      // Add popup
      marker.bindPopup(`
        <div class="p-2">
          <h3 class="font-semibold text-lg mb-1">${ghat.name}</h3>
          <p class="text-sm text-gray-600 mb-2">
            ${ghat.description || "Sacred ghat along the Ganges"}
          </p>
          <p class="text-xs text-gray-500 mb-2">
            Lat: ${ghat.latitude.toFixed(6)}, Lng: ${ghat.longitude.toFixed(6)}
          </p>
        </div>
      `);

      // Add click handler
      marker.on('click', () => {
        onGhatSelect(ghat);
      });

      clusterGroup.addLayer(marker);
    });

    // Cleanup
    return () => {
      if (clusterGroupRef.current) {
        map.removeLayer(clusterGroupRef.current);
        clusterGroupRef.current = null;
      }
    };
  }, [map, ghats, onGhatSelect, getVisitedStatus, selectedGhat]);

  return null;
}
