import { BrowserRouter } from 'react-router-dom';
import ColdStartBanner from './components/ColdStartBanner';
import ErrorBoundary from './components/ErrorBoundary';
import Navbar from './components/layout/Navbar';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors duration-150 dark:bg-slate-950 dark:text-slate-100">
          <ColdStartBanner />
          <Navbar />
          <AppRoutes />
        </div>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
