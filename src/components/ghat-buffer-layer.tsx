import React from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import type { Ghat } from '@shared/schema';

interface GhatBufferLayerProps {
  ghats: Ghat[];
  showBuffer?: boolean;
  bufferRadius?: number; // in meters
  selectedGhat?: Ghat | null;
  showSquares?: boolean;
  squareSize?: number; // in meters
}

const GhatBufferLayer: React.FC<GhatBufferLayerProps> = ({ 
  ghats, 
  showBuffer = true, 
  bufferRadius = 2,
  selectedGhat,
  showSquares = true,
  squareSize = 4
}) => {
  const map = useMap();
  const bufferLayersRef = React.useRef<L.Layer[]>([]);
  const squareLayersRef = React.useRef<L.Layer[]>([]);

  React.useEffect(() => {
    if (!showBuffer || !ghats.length) {
      // Clear existing buffer layers
      bufferLayersRef.current.forEach(layer => map.removeLayer(layer));
      bufferLayersRef.current = [];
    } else {
      // Clear existing buffer layers
      bufferLayersRef.current.forEach(layer => map.removeLayer(layer));
      bufferLayersRef.current = [];

      // Add new buffer layers
      const newBufferLayers: L.Layer[] = [];
      
      ghats.forEach((ghat) => {
        if (ghat.latitude === undefined || ghat.longitude === undefined) return;

        const ghatLatLng = L.latLng(ghat.latitude, ghat.longitude);
        
        // Create buffer circle
        const bufferCircle = L.circle(ghatLatLng, {
          radius: bufferRadius,
          color: selectedGhat?.id === ghat.id ? '#ff4444' : '#ff6b6b',
          fillColor: selectedGhat?.id === ghat.id ? '#ff4444' : '#ff6b6b',
          fillOpacity: selectedGhat?.id === ghat.id ? 0.4 : 0.2,
          weight: selectedGhat?.id === ghat.id ? 3 : 2,
          dashArray: '5, 5'
        }).bindPopup(`
          <div style="min-width: 200px;">
            <h3 style="font-weight: bold; margin-bottom: 8px; color: #1e40af;">${ghat.name}</h3>
            <p style="margin-bottom: 8px; font-size: 14px;">${ghat.description || "Sacred ghat along the Ganges"}</p>
            <p style="font-size: 12px; color: #666; margin-bottom: 4px;">
              <strong>Buffer:</strong> ${bufferRadius}m radius
            </p>
            <p style="font-size: 12px; color: #666;">
              <strong>Coordinates:</strong> ${ghat.latitude.toFixed(6)}, ${ghat.longitude.toFixed(6)}
            </p>
          </div>
        `);

        map.addLayer(bufferCircle);
        newBufferLayers.push(bufferCircle);
      });

      bufferLayersRef.current = newBufferLayers;
    }

    // Handle square drawing
    if (!showSquares || !ghats.length) {
      // Clear existing square layers
      squareLayersRef.current.forEach(layer => map.removeLayer(layer));
      squareLayersRef.current = [];
    } else {
      // Clear existing square layers
      squareLayersRef.current.forEach(layer => map.removeLayer(layer));
      squareLayersRef.current = [];

      // Add new square layers
      const newSquareLayers: L.Layer[] = [];
      
      ghats.forEach((ghat) => {
        if (ghat.latitude === undefined || ghat.longitude === undefined) return;

        const ghatLatLng = L.latLng(ghat.latitude, ghat.longitude);
        
        // Calculate square coordinates positioned outside the buffer circle
        const bufferDistance = bufferRadius + (squareSize / 2) + 1; // 1m gap between circle and square
        
        // Create 4 squares positioned around the circle (top, right, bottom, left)
        const positions = [
          { offsetLat: bufferDistance / 111320, offsetLng: 0 }, // Top
          { offsetLat: 0, offsetLng: bufferDistance / (111320 * Math.cos(ghat.latitude * Math.PI / 180)) }, // Right
          { offsetLat: -bufferDistance / 111320, offsetLng: 0 }, // Bottom
          { offsetLat: 0, offsetLng: -bufferDistance / (111320 * Math.cos(ghat.latitude * Math.PI / 180)) } // Left
        ];

        positions.forEach((pos, index) => {
          const squareCenterLat = ghat.latitude + pos.offsetLat;
          const squareCenterLng = ghat.longitude + pos.offsetLng;
          
          // Calculate square corners
          const halfSize = squareSize / 2;
          const latOffset = halfSize / 111320;
          const lngOffset = halfSize / (111320 * Math.cos(ghat.latitude * Math.PI / 180));
          
          const squareBounds = [
            [squareCenterLat - latOffset, squareCenterLng - lngOffset],
            [squareCenterLat + latOffset, squareCenterLng + lngOffset]
          ] as L.LatLngBoundsLiteral;

          const square = L.rectangle(squareBounds, {
            color: selectedGhat?.id === ghat.id ? '#2563eb' : '#3b82f6',
            fillColor: selectedGhat?.id === ghat.id ? '#2563eb' : '#3b82f6',
            fillOpacity: selectedGhat?.id === ghat.id ? 0.4 : 0.2,
            weight: selectedGhat?.id === ghat.id ? 3 : 2,
            dashArray: '3, 3'
          }).bindPopup(`
            <div style="min-width: 200px;">
              <h3 style="font-weight: bold; margin-bottom: 8px; color: #1e40af;">${ghat.name}</h3>
              <p style="margin-bottom: 8px; font-size: 14px;">${ghat.description || "Sacred ghat along the Ganges"}</p>
              <p style="font-size: 12px; color: #666; margin-bottom: 4px;">
                <strong>Square ${index + 1}:</strong> ${squareSize}m × ${squareSize}m
              </p>
              <p style="font-size: 12px; color: #666;">
                <strong>Position:</strong> ${['Top', 'Right', 'Bottom', 'Left'][index]}
              </p>
              <p style="font-size: 12px; color: #666;">
                <strong>Coordinates:</strong> ${squareCenterLat.toFixed(6)}, ${squareCenterLng.toFixed(6)}
              </p>
            </div>
          `);

          map.addLayer(square);
          newSquareLayers.push(square);
        });
      });

      squareLayersRef.current = newSquareLayers;
    }

    // Cleanup function
    return () => {
      bufferLayersRef.current.forEach(layer => map.removeLayer(layer));
      bufferLayersRef.current = [];
      squareLayersRef.current.forEach(layer => map.removeLayer(layer));
      squareLayersRef.current = [];
    };
  }, [map, ghats, showBuffer, bufferRadius, selectedGhat, showSquares, squareSize]);

  return null;
};

export default GhatBufferLayer;
