import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { I18nProvider } from './i18n';
import { ProjectProvider } from './store/project';
import { ThemeProvider } from './theme';
import './styles.css';

const container = document.getElementById('root');
if (!container) throw new Error('#root not found');

createRoot(container).render(
  <StrictMode>
    <ThemeProvider>
      <I18nProvider>
        <ProjectProvider>
          <App />
        </ProjectProvider>
      </I18nProvider>
    </ThemeProvider>
  </StrictMode>,
);
