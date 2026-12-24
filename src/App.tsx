import { lazy, Suspense, useEffect, useState } from 'react';
import { AppHeader } from '@/components/layout/AppHeader';
import { UploadScreen } from '@/components/upload/UploadScreen';
import { SettingsSection } from '@/components/settings/SettingsSection';
import { usePortfolio } from '@/hooks/usePortfolio';

// Charts are the heaviest part of the app, so they load only once there is data.
const Dashboard = lazy(() => import('@/components/dashboard/Dashboard').then((m) => ({ default: m.Dashboard })));

export default function App() {
  const portfolio = usePortfolio();
  const dragging = useWindowFileDrop(portfolio.importFiles);

  return (
    <div className="min-h-svh">
      <AppHeader portfolio={portfolio} />
      <main>
        {portfolio.analysis ? (
          <Suspense fallback={<div className="h-[60svh] animate-pulse bg-primary/80" aria-label="Loading dashboard" />}>
            <Dashboard analysis={portfolio.analysis} settings={<SettingsSection portfolio={portfolio} className="border-t-0" />} />
          </Suspense>
        ) : (
          <>
            <UploadScreen onFiles={portfolio.importFiles} busy={portfolio.busy} />
            {portfolio.files.length > 0 && <SettingsSection portfolio={portfolio} />}
          </>
        )}
      </main>
      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-primary/90 font-heading text-5xl font-extrabold text-primary-foreground">
          Drop files to add them
        </div>
      )}
    </div>
  );
}

/** Lets files be dropped anywhere on the page. */
function useWindowFileDrop(onFiles: (files: File[]) => void) {
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    let depth = 0;
    const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes('Files');
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth++;
      setDragging(true);
    };
    const over = (e: DragEvent) => hasFiles(e) && e.preventDefault();
    const leave = () => {
      depth = Math.max(0, depth - 1);
      if (!depth) setDragging(false);
    };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setDragging(false);
      if (e.dataTransfer?.files.length) onFiles([...e.dataTransfer.files]);
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragover', over);
    window.addEventListener('dragleave', leave);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragover', over);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('drop', drop);
    };
  }, [onFiles]);
  return dragging;
}
