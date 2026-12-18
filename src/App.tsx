import { lazy, Suspense, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import OneNightHome from './pages/oneNight/OneNightHome';
import OneNightRsvp from './pages/oneNight/OneNightRsvp';
import OneNightAbout from './pages/oneNight/OneNightAbout';
import History from './pages/History';
import HallOfFame from './pages/HallOfFame';
import Media from './pages/Media';
import Videos from './pages/Videos';
import NomineesGuide from './pages/NomineesGuide';
import Vote from './pages/Vote/Vote';
import AdminDashboard from './pages/Admin/Dashboard';
import Presentation from './pages/Admin/Presentation';
import BackstageTimer from './pages/BackstageTimer';
import { isPlannerPath, plannerPageTitle } from './planner/routes';
import './index.css';

// The planner is private and loaded on demand so public pages don't download it.
const PlannerApp = lazy(() => import('./planner/PlannerApp'));

const BASE_TITLE = 'The 2026 Award Sharemony';

const DEFAULT_ADMIN_SLUG = 'results-HOST2026';
const configuredAdminSlug = import.meta.env.VITE_ADMIN_SLUG?.trim();
const adminSlug = configuredAdminSlug || DEFAULT_ADMIN_SLUG;
const adminRoutePath = `/${adminSlug.replace(/^\/+/, '')}`;

function getPageTitle(pathname: string): string {
  if (pathname === '/') return 'Revolutionizing movies | The 2027 Seanscars';
  if (pathname === '/rsvp') return 'RSVP | The 2027 Seanscars';
  if (pathname === '/info') return 'About | The 2027 Seanscars';
  if (pathname === '/history') return `History | ${BASE_TITLE}`;
  if (pathname === '/hall-of-fame') return `Hall of Fame | ${BASE_TITLE}`;
  if (pathname === '/media') return `Past Songs | ${BASE_TITLE}`;
  if (pathname === '/videos') return '2026 Award Sharemony Videos';
  if (pathname === '/nominees') return `Adam Awards | ${BASE_TITLE}`;
  if (pathname === '/vote' || pathname === '/voting') return `Vote | ${BASE_TITLE}`;
  if (pathname === '/backstage' || pathname === '/timer') return `Backstage Timer | ${BASE_TITLE}`;
  if (isPlannerPath(pathname)) return plannerPageTitle(pathname);
  if (pathname === `${adminRoutePath}/present`) return `Presentation | ${BASE_TITLE}`;
  if (pathname === adminRoutePath || pathname.startsWith(`${adminRoutePath}/`)) return `Admin Dashboard | ${BASE_TITLE}`;
  return BASE_TITLE;
}

function AppContent() {
  const location = useLocation();

  useEffect(() => {
    document.title = getPageTitle(location.pathname);
  }, [location.pathname]);
  const isVotePath = location.pathname === '/vote' || location.pathname === '/voting';
  const isBackstagePath = location.pathname === '/backstage' || location.pathname === '/timer';
  const isAdminPath =
    location.pathname === adminRoutePath ||
    location.pathname.startsWith(`${adminRoutePath}/`);
  const isPlanner = isPlannerPath(location.pathname);
  const hideNavbar = isVotePath || isAdminPath || isBackstagePath || isPlanner;

  if (location.pathname === '/') return <OneNightHome />;
  if (location.pathname === '/rsvp') return <OneNightRsvp />;
  if (location.pathname === '/info') return <OneNightAbout />;

  return (
    <div className="app">
      {!hideNavbar && <Navbar />}
      <main>
        <Routes>
          <Route path="/history" element={<History />} />
          <Route path="/hall-of-fame" element={<HallOfFame />} />
          <Route path="/media" element={<Media />} />
          <Route path="/videos" element={<Videos />} />
          <Route path="/nominees" element={<NomineesGuide />} />
          <Route path="/vote" element={<Vote />} />
          <Route path="/voting" element={<Vote />} />
          <Route path="/backstage" element={<BackstageTimer />} />
          <Route path="/timer" element={<BackstageTimer />} />
          <Route path={adminRoutePath} element={<AdminDashboard />} />
          <Route path={`${adminRoutePath}/present`} element={<Presentation />} />
          <Route
            path="/plan/*"
            element={
              <Suspense fallback={null}>
                <PlannerApp />
              </Suspense>
            }
          />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
