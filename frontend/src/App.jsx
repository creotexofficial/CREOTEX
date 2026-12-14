import React, { Suspense, lazy } from 'react';
import { CartProvider, useCart } from './context/CartContext';
import { Header } from './components/layout/Header';
import { MegaNav } from './components/layout/MegaNav';
import { HeroSlider } from './components/home/HeroSlider';
import { FilamentSection } from './components/home/FilamentSection';
import { CatalogSection } from './components/home/CatalogSection';
import { ShowcaseSplitSections } from './components/home/ShowcaseSplitSections';
import { ValueStrip } from './components/home/ValueStrip';
import { Footer } from './components/layout/Footer';

// Code-Splitting Lazy Components so regular home visitors download ONLY the storefront home code
const NeuralBackground = lazy(() => import('./components/layout/NeuralBackground').then(m => ({ default: m.NeuralBackground })));
const FilamentHubPage = lazy(() => import('./components/home/FilamentHubPage').then(m => ({ default: m.FilamentHubPage })));
const Custom3DPrintPage = lazy(() => import('./components/home/Custom3DPrintPage').then(m => ({ default: m.Custom3DPrintPage })));
const CartDrawer = lazy(() => import('./components/modals/CartDrawer').then(m => ({ default: m.CartDrawer })));
const QuickViewModal = lazy(() => import('./components/modals/QuickViewModal').then(m => ({ default: m.QuickViewModal })));
const CheckoutModal = lazy(() => import('./components/modals/CheckoutModal').then(m => ({ default: m.CheckoutModal })));
const TrackOrderModal = lazy(() => import('./components/modals/TrackOrderModal').then(m => ({ default: m.TrackOrderModal })));
const AuthModal = lazy(() => import('./components/modals/AuthModal').then(m => ({ default: m.AuthModal })));
const AdminLayout = lazy(() => import('./components/admin/AdminLayout').then(m => ({ default: m.AdminLayout })));
const AdminLogin = lazy(() => import('./components/admin/AdminLogin').then(m => ({ default: m.AdminLogin })));
const NotFoundPage = lazy(() => import('./components/common/NotFoundPage').then(m => ({ default: m.NotFoundPage })));

const AppContent = () => {
  const { currentView, currentUser } = useCart();

  if (currentView === 'admin') {
    const hasAuthToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('creotex_auth_token'));
    return (
      <Suspense fallback={<div style={{ minHeight: '100vh', background: '#09090B', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F97316' }}>Loading Creotex Suite...</div>}>
        {currentUser?.role === 'super_admin' && hasAuthToken ? (
          <AdminLayout />
        ) : (
          <AdminLogin />
        )}
      </Suspense>
    );
  }

  // Dedicated 3D Printer Filament & Materials Hub View (Lazy-loaded on demand)
  if (currentView === 'filaments') {
    return (
      <>
        <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>Loading Filament Hub...</div>}>
          <FilamentHubPage />
          <CartDrawer />
          <QuickViewModal />
          <CheckoutModal />
          <TrackOrderModal />
          <AuthModal />
        </Suspense>
      </>
    );
  }

  // Dedicated Custom 3D Printing Service Page View (Lazy-loaded on demand)
  if (currentView === 'custom-3d-print') {
    return (
      <>
        <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>Loading Custom 3D Studio...</div>}>
          <Custom3DPrintPage />
          <CartDrawer />
          <QuickViewModal />
          <CheckoutModal />
          <TrackOrderModal />
          <AuthModal />
        </Suspense>
      </>
    );
  }

  // Dedicated 404 Error Page View (Lazy-loaded on unknown routes)
  if (currentView === '404') {
    return (
      <div className="creotex-app-root" style={{ position: 'relative', zIndex: 1 }}>
        <Header />
        <MegaNav />
        <Suspense fallback={<div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>Loading...</div>}>
          <NotFoundPage />
          <CartDrawer />
          <QuickViewModal />
          <CheckoutModal />
          <TrackOrderModal />
          <AuthModal />
        </Suspense>
        <Footer />
      </div>
    );
  }

  return (
    <>
      {/* Optimized Canvas Particle Background (Lazy-loaded) */}
      <Suspense fallback={null}>
        <NeuralBackground />
      </Suspense>

      <div className="creotex-app-root" style={{ position: 'relative', zIndex: 1 }}>
        {/* Layout Header */}
        <Header />
        <MegaNav />

        {/* Main Content Sections: Strictly 2 Core Sections */}
        <main id="main-content">
          <HeroSlider />

          {/* Section 1: 3D Filament Spool */}
          <FilamentSection />

          {/* Section 2: 3D Print Product */}
          <CatalogSection />

          {/* Section 3: 3D Filament & Custom 3D Model Split Showcases */}
          <ShowcaseSplitSections />

          {/* 3D Print Quality & Trust Guarantee Strip */}
          <ValueStrip />
        </main>


        {/* Footer */}
        <Footer />

        {/* Interactive Drawers & Modals (Lazy Loaded on Demand) */}
        <Suspense fallback={null}>
          <CartDrawer />
          <QuickViewModal />
          <CheckoutModal />
          <TrackOrderModal />
          <AuthModal />
        </Suspense>
      </div>
    </>
  );
};

export const App = () => {
  return (
    <CartProvider>
      <AppContent />
    </CartProvider>
  );
};

export default App;
