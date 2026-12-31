import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {DeviceThemeProvider} from './ui/ThemeContext.tsx';
import {AuthProvider} from './firebase/AuthContext.tsx';
import {AccessProvider} from './ui/AccessContext.tsx';
import {DesignProvider} from './ui/DesignContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <AuthProvider>
    <AccessProvider>
      <DesignProvider>
        <DeviceThemeProvider>
          <App />
        </DeviceThemeProvider>
      </DesignProvider>
    </AccessProvider>
  </AuthProvider>
);
