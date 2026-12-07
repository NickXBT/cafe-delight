import React, { useState } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ChefHat, ExternalLink, Menu, RotateCcw } from 'lucide-react';
import { useTadkaStore } from '../../context/TadkaStoreContext';
import { OwnerSidebar } from './OwnerSidebar';

export const OwnerLayout: React.FC = () => {
  const { db, resetDemoData } = useTadkaStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  if (!db.auth.ownerAuthenticated) {
    return <Navigate to="/owner/login" state={{ from: location.pathname }} replace />;
  }

  return (
    <div className="min-h-screen bg-stone-50 text-charcoal-950 flex">
      <OwnerSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Admin Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-stone-200 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-7 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-stone-200 p-2 text-stone-700 hover:bg-stone-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-forest-800">
                Owner Workspace
              </p>
              <p className="text-sm font-semibold text-charcoal-950">
                {db.settings.name} Management Console
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {db.tables[0] && (
              <Link
                to={`/menu/${encodeURIComponent(db.tables[0].token)}?r=${encodeURIComponent(db.settings.restaurantId)}&t=${encodeURIComponent(db.tables[0].id)}`}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-charcoal-900 hover:border-forest-800"
              >
                Customer Menu <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            )}
            <Link
              to="/kitchen/login"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-1.5 text-xs font-bold text-espresso-950 hover:bg-amber-100"
            >
              <ChefHat className="h-3.5 w-3.5 text-amber-700" /> Kitchen KDS
            </Link>
            <Link
              to="/"
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-charcoal-900 hover:border-forest-800"
            >
              Demo Hub
            </Link>
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest-900/10 px-3 py-1.5 text-xs font-bold text-forest-900 hover:bg-forest-900/15"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

