import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { pagesConfig } from './pages.config'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { ProjectProvider } from '@/lib/ProjectContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import Analytics from './pages/Analytics';
import SharedViewer from './pages/SharedViewer';
import Collab from './pages/Collab';
import ModulCombinations from './pages/ModulCombinations';
import Analysen from './pages/Analysen';
import Shares from './pages/Shares';

const { Pages, Layout, mainPage } = pagesConfig;
const mainPageKey = mainPage ?? Object.keys(Pages)[0];
const MainPage = mainPageKey ? Pages[mainPageKey] : <></>;

const LayoutWrapper = ({ children, currentPageName }) => Layout ?
  <Layout currentPageName={currentPageName}>{children}</Layout>
  : <>{children}</>;

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/" element={
        <LayoutWrapper currentPageName={mainPageKey}>
          <MainPage />
        </LayoutWrapper>
      } />
      {Object.entries(Pages).map(([path, Page]) => (
        <Route
          key={path}
          path={`/${path}`}
          element={
            <LayoutWrapper currentPageName={path}>
              <Page />
            </LayoutWrapper>
          }
        />
      ))}
      <Route
        path="/Analytics"
        element={
          <LayoutWrapper currentPageName="Analytics">
            <Analytics />
          </LayoutWrapper>
        }
      />
      <Route path="/SharedViewer" element={<SharedViewer />} />
      <Route
        path="/Collab"
        element={
          <LayoutWrapper currentPageName="Collab">
            <Collab />
          </LayoutWrapper>
        }
      />
      <Route
        path="/ModuleCombinations"
        element={
          <LayoutWrapper currentPageName="ModuleCombinations">
            <ModulCombinations />
          </LayoutWrapper>
        }
      />
      <Route
        path="/Analysen"
        element={
          <LayoutWrapper currentPageName="Analysen">
            <Analysen />
          </LayoutWrapper>
        }
      />
      <Route
        path="/Shares"
        element={
          <LayoutWrapper currentPageName="Shares">
            <Shares />
          </LayoutWrapper>
        }
      />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <ProjectProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </QueryClientProvider>
      </ProjectProvider>
    </AuthProvider>
  )
}

export default App