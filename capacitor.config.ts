interface HexavoraCapacitorConfig {
  appId: string;
  appName: string;
  webDir: string;
  backgroundColor: string;
  server: {
    androidScheme: 'https' | 'http';
    cleartext?: boolean;
  };
  android?: {
    backgroundColor?: string;
    allowMixedContent?: boolean;
  };
  plugins?: {
    SplashScreen?: {
      backgroundColor?: string;
      launchShowDuration?: number;
      showSpinner?: boolean;
    };
  };
}

const config: HexavoraCapacitorConfig = {
  appId: 'com.hexavora.app',
  appName: 'Hexavora',
  webDir: 'dist',
  backgroundColor: '#0B0F13',
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    backgroundColor: '#0B0F13',
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      backgroundColor: '#0B0F13',
      launchShowDuration: 600,
      showSpinner: false,
    },
  },
};

export default config;
