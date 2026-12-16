import type { CapacitorConfig } from '@capacitor/cli';

// Replace this with the HTTPS address of the deployed Flask service before
// building the Android application (no trailing slash).
const config: CapacitorConfig = {
  appId: 'in.geohazard.reporter',
  appName: 'GeoHazard',
  webDir: 'www',
  server: {
    url: 'https://YOUR-DOMAIN.example',
    cleartext: false,
    allowNavigation: ['YOUR-DOMAIN.example']
  }
};

export default config;
