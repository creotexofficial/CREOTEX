import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Home,
  Layers,
  Printer,
  PackageSearch
} from 'lucide-react';
import { useCart } from '../../context/CartContext';

export const NotFoundPage = () => {
  const {
    navigateToHome,
    navigateToFilaments,
    navigateToCustom3DPrint,
    openTrackOrderModal,
    theme
  } = useCart();

  const currentPath =
    typeof window !== 'undefined'
      ? `${window.location.pathname}${window.location.search}${window.location.hash}`
      : '/404';

  const handleGoBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back();
    } else {
      navigateToHome();
    }
  };

  const isDark = theme !== 'light';

  return (
    <main
      style={{
        minHeight: 'calc(100vh - 160px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 20px',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Subtle Brand Ambient Glow */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          width: '420px',
          height: '420px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(249, 115, 22, 0.14) 0%, transparent 70%)',
          filter: 'blur(40px)',
          pointerEvents: 'none',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)'
        }}
      />

      <section
        style={{
          width: '100%',
          maxWidth: '640px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          borderRadius: '20px',
          padding: '40px 28px',
          textAlign: 'center',
          boxShadow: 'var(--shadow-lg)',
          position: 'relative',
          zIndex: 1
        }}
      >
        {/* Status Pill */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 14px',
            borderRadius: '999px',
            background: 'rgba(249, 115, 22, 0.12)',
            border: '1px solid rgba(249, 115, 22, 0.35)',
            color: 'var(--primary)',
            fontSize: '0.8rem',
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            marginBottom: '18px'
          }}
        >
          <AlertTriangle size={14} />
          <span>Error 404 • Route Not Found</span>
        </div>

        {/* 404 Display Number */}
        <div
          style={{
            fontFamily: 'Outfit, sans-serif',
            fontSize: 'clamp(4rem, 12vw, 6.2rem)',
            fontWeight: 900,
            lineHeight: 1,
            letterSpacing: '-0.04em',
            background: 'linear-gradient(135deg, #F97316 0%, #FB923C 55%, #EA580C 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '12px'
          }}
        >
          404
        </div>

        <h1
          style={{
            fontFamily: 'Outfit, sans-serif',
            fontSize: 'clamp(1.35rem, 3.5vw, 1.85rem)',
            fontWeight: 800,
            color: 'var(--text-primary)',
            marginBottom: '10px'
          }}
        >
          Oops! This page wasn&apos;t found on Creotex
        </h1>

        <p
          style={{
            color: 'var(--text-secondary)',
            fontSize: '0.96rem',
            maxWidth: '480px',
            margin: '0 auto 18px',
            lineHeight: 1.6
          }}
        >
          The URL you tried to open doesn&apos;t exist or may have been moved. Jump back to the storefront or pick a quick destination below.
        </p>

        {/* Attempted Path Chip */}
        {currentPath && (
          <div
            style={{
              display: 'inline-block',
              maxWidth: '100%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              padding: '6px 12px',
              borderRadius: '8px',
              background: isDark ? 'rgba(255, 255, 255, 0.05)' : '#FFF7ED',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-muted)',
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: '0.8rem',
              marginBottom: '26px'
            }}
            title={currentPath}
          >
            {currentPath}
          </div>
        )}

        {/* Primary Action Buttons */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px',
            justifyContent: 'center',
            marginBottom: '26px'
          }}
        >
          <button
            type="button"
            onClick={navigateToHome}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 22px',
              borderRadius: '10px',
              border: 'none',
              background: 'linear-gradient(135deg, #F97316, #EA580C)',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '0.95rem',
              cursor: 'pointer',
              boxShadow: '0 6px 18px rgba(249, 115, 22, 0.32)'
            }}
          >
            <Home size={17} />
            <span>Back to Home</span>
          </button>

          <button
            type="button"
            onClick={handleGoBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 20px',
              borderRadius: '10px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontWeight: 600,
              fontSize: '0.95rem',
              cursor: 'pointer'
            }}
          >
            <ArrowLeft size={17} />
            <span>Go Back</span>
          </button>
        </div>

        {/* Helpful Storefront Shortcuts */}
        <div
          style={{
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: '20px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '10px'
          }}
        >
          <button
            type="button"
            onClick={() => navigateToFilaments('all')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '10px 12px',
              borderRadius: '10px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-input)',
              color: 'var(--text-primary)',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <Layers size={15} style={{ color: 'var(--primary)' }} />
            <span>3D Filaments</span>
          </button>

          <button
            type="button"
            onClick={navigateToCustom3DPrint}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '10px 12px',
              borderRadius: '10px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-input)',
              color: 'var(--text-primary)',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <Printer size={15} style={{ color: 'var(--primary)' }} />
            <span>Custom 3D Print</span>
          </button>

          <button
            type="button"
            onClick={() => openTrackOrderModal('')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '10px 12px',
              borderRadius: '10px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-input)',
              color: 'var(--text-primary)',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <PackageSearch size={15} style={{ color: 'var(--primary)' }} />
            <span>Track Order</span>
          </button>
        </div>
      </section>
    </main>
  );
};

export default NotFoundPage;
