import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'fr.nova.viescolaire',
  appName: 'NOVA — Vie scolaire',
  webDir: 'dist',
  // The native shell serves the bundled PWA. Set VITE_API_BASE_URL at build time
  // when pointing a native build to a separately deployed HTTPS API.
};

export default config;
