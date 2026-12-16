import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ir.ilianalift.app',
  appName: 'IlianaLift',
  webDir: 'dist',
  server: {
    // Capacitor Android uses https://localhost as the WebView origin.
    // The Worker explicitly allows this origin for credentialed API calls.
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
