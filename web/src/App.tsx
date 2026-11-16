import React, { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { FeaturesPage } from './pages/FeaturesPage';
import { DownloadsPage } from './pages/DownloadsPage';
import { SecurityPage } from './pages/SecurityPage';
import { DocsPage } from './pages/DocsPage';

function getPathFromHash(): string {
  const hash = window.location.hash.replace(/^#/, '');
  return hash || '/';
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(getPathFromHash);

  useEffect(() => {
    const onHashChange = () => {
      setCurrentPath(getPathFromHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (path: string) => {
    window.location.hash = path;
  };

  const renderPage = () => {
    if (currentPath === '/' || currentPath === '') {
      return <HomePage navigate={navigate} />;
    }
    if (currentPath === '/features') {
      return <FeaturesPage navigate={navigate} />;
    }
    if (currentPath === '/downloads') {
      return <DownloadsPage />;
    }
    if (currentPath === '/security') {
      return <SecurityPage />;
    }
    if (currentPath === '/docs') {
      return <DocsPage slug="overview" navigate={navigate} />;
    }
    if (currentPath.startsWith('/docs/')) {
      const slug = currentPath.replace('/docs/', '');
      return <DocsPage slug={slug} navigate={navigate} />;
    }
    return <HomePage navigate={navigate} />;
  };

  return (
    <div className="min-h-screen bg-[#06090e] text-slate-200 flex flex-col">
      <Navbar currentPath={currentPath} navigate={navigate} />
      {renderPage()}
      <Footer navigate={navigate} />
    </div>
  );
}
