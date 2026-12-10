import React, { useEffect, useRef } from 'react';
import { GOOGLE_ADS_CONFIG } from '../../config/googleAdsConfig';

const ADSENSE_SCRIPT_ID = 'creotex-google-adsense-script';

const ensureAdsenseScript = (clientId) => {
  if (typeof document === 'undefined' || !clientId) return;
  if (
    document.getElementById(ADSENSE_SCRIPT_ID) ||
    document.querySelector('script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]')
  ) {
    return;
  }

  const script = document.createElement('script');
  script.id = ADSENSE_SCRIPT_ID;
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
  document.head.appendChild(script);
};

export const HeroSideAdSlot = ({ position = 'left' }) => {
  const insRef = useRef(null);
  const pushedSlotRef = useRef(null);

  const slotConfig = GOOGLE_ADS_CONFIG.slots?.[position] || {};
  const clientId = (GOOGLE_ADS_CONFIG.adsenseClientId || '').trim();
  const slotId = (slotConfig.slotId || '').trim();
  const adLink = (slotConfig.adLink || '').trim();
  const imageUrl = (slotConfig.imageUrl || '').trim();

  const hasAdsense = Boolean(clientId && slotId);

  useEffect(() => {
    if (!GOOGLE_ADS_CONFIG.enabled || !hasAdsense || !insRef.current) return;

    const slotSignature = `${clientId}:${slotId}:${position}`;
    if (pushedSlotRef.current === slotSignature) return;

    ensureAdsenseScript(clientId);

    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      pushedSlotRef.current = slotSignature;
    } catch (err) {
      console.warn(`[HeroSideAdSlot:${position}] AdSense push failed:`, err);
    }
  }, [hasAdsense, clientId, slotId, position]);

  if (!GOOGLE_ADS_CONFIG.enabled) {
    return null;
  }

  return (
    <aside
      className={`hero-side-ad-rail hero-side-ad-rail--${position}`}
      aria-label={`Google Advertisement ${position}`}
    >
      <div className={`hero-side-ad-box ${hasAdsense || adLink ? 'hero-side-ad-box--live' : ''}`}>
        {!hasAdsense && <span className="hero-side-ad-badge">AD</span>}

        {hasAdsense ? (
          <ins
            ref={insRef}
            className="adsbygoogle hero-side-ad-ins"
            style={{ display: 'block', width: '100%', height: '100%' }}
            data-ad-client={clientId}
            data-ad-slot={slotId}
            data-ad-format={slotConfig.format || 'auto'}
            data-full-width-responsive={slotConfig.fullWidthResponsive !== false ? 'true' : 'false'}
          />
        ) : adLink && imageUrl ? (
          <a
            href={adLink}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="hero-side-ad-link"
          >
            <img
              src={imageUrl}
              alt={slotConfig.alt || 'Google Advertisement'}
              className="hero-side-ad-img"
              loading="lazy"
            />
          </a>
        ) : adLink ? (
          <iframe
            src={adLink}
            title={slotConfig.alt || `Google Ad ${position}`}
            className="hero-side-ad-iframe"
            loading="lazy"
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-same-origin"
          />
        ) : (
          <div className="hero-side-ad-placeholder">
            <span className="hero-side-ad-title">Google Ads</span>
            <span className="hero-side-ad-sub">Ad Space</span>
          </div>
        )}
      </div>
    </aside>
  );
};
