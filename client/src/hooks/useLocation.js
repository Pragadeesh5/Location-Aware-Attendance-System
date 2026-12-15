import { useState } from 'react';
export function useLocation() {
  const [locating, setLocating] = useState(false);
  async function locate() {
    if (!window.isSecureContext) throw new Error('Location needs HTTPS. Open the secure college URL, or use localhost for development.');
    if (!navigator.geolocation) throw new Error('Your browser does not support location. Try a recent mobile browser.');
    setLocating(true);
    try {
      return await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          position => resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude, accuracyM: position.coords.accuracy }),
          error => {
            const messages = {
              1: 'Location permission was denied. Allow location in your browser site settings and retry.',
              2: 'Your location is unavailable. Enable device location services and retry near a window.',
              3: 'Location took too long. Move to a place with better reception and retry.'
            };
            reject(new Error(messages[error.code] || 'Unable to get your location. Please retry.'));
          },
          { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
        );
      });
    } finally { setLocating(false); }
  }
  return { locate, locating };
}
