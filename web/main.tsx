import {createRoot} from 'react-dom/client';
import Home from '../app/page';
import AppErrorBoundary from '../app/app-error';
import '../app/globals.css';
createRoot(document.getElementById('root')!).render(<AppErrorBoundary><Home/></AppErrorBoundary>);
