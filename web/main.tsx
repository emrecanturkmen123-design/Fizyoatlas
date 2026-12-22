import {createRoot} from 'react-dom/client';
import Home from '../app/page';
import AppErrorBoundary from '../app/app-error';
import {applyTheme,loadTheme} from '../app/theme';
import '../app/globals.css';
applyTheme(loadTheme());
createRoot(document.getElementById('root')!).render(<AppErrorBoundary><Home/></AppErrorBoundary>);
