import React, { useId } from 'react';
import { resolveImageUrl } from '../../data/productImages';

const isDeletedFilamentAsset = (url) =>
  typeof url === 'string' && url.trim().startsWith('/filaments/');

/**
 * Resolve and sanitize filament image URLs, filtering out removed static `/filaments/` files.
 */
export const sanitizeFilamentUrl = (raw) => {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || isDeletedFilamentAsset(trimmed)) return '';
  const resolved = resolveImageUrl(trimmed) || trimmed;
  if (!resolved || isDeletedFilamentAsset(resolved)) return '';
  return resolved;
};

/**
 * Extract valid, non-deleted, non-failed image URLs for a filament color entry.
 */
export const getValidColorImages = (color, failedUrls) => {
  if (!color) return [];
  const rawList = Array.isArray(color.images) && color.images.length > 0
    ? color.images
    : (color.image ? [color.image] : []);

  const valid = [];
  const seen = new Set();
  rawList.forEach((raw) => {
    const clean = sanitizeFilamentUrl(raw);
    if (!clean) return;
    if (failedUrls && failedUrls.has(clean)) return;
    if (seen.has(clean)) return;
    seen.add(clean);
    valid.push(clean);
  });
  return valid;
};

/**
 * Clean 3D Vector Spool SVG used when a color does not yet have an uploaded photo.
 * Prevents broken/empty placeholder frames across all filament categories.
 */
export const VectorSpoolSvg = ({
  colorHex = '#111111',
  colorName = 'Filament',
  compact = false
}) => {
  const uid = useId().replace(/:/g, '');
  const flangeId = `spoolFlange-${uid}`;
  const windingId = `spoolWinding-${uid}`;
  const hubId = `spoolHub-${uid}`;
  const hex = colorHex || '#64748B';

  return (
    <svg
      viewBox="0 0 320 320"
      role="img"
      aria-label={`${colorName} 3D filament spool`}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        padding: compact ? '6px' : '22px',
        filter: compact
          ? 'drop-shadow(0 3px 6px rgba(15, 23, 42, 0.14))'
          : 'drop-shadow(0 12px 24px rgba(15, 23, 42, 0.18))'
      }}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id={flangeId} cx="45%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="65%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </radialGradient>
        <linearGradient id={windingId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.35" />
          <stop offset="28%" stopColor={hex} />
          <stop offset="72%" stopColor={hex} />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.45" />
        </linearGradient>
        <linearGradient id={hubId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.38" />
        </linearGradient>
      </defs>

      <circle cx="160" cy="160" r="142" fill={`url(#${flangeId})`} stroke="#475569" strokeWidth="4" />
      <circle cx="160" cy="160" r="136" fill="none" stroke="#64748B" strokeWidth="1.5" strokeOpacity="0.45" />

      <circle cx="160" cy="160" r="126" fill={`url(#${windingId})`} stroke="#0F172A" strokeWidth="2" />

      {!compact && (
        <>
          <circle cx="160" cy="160" r="118" fill="none" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.24" />
          <circle cx="160" cy="160" r="108" fill="none" stroke="#000000" strokeWidth="1" strokeOpacity="0.28" />
          <circle cx="160" cy="160" r="98" fill="none" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.2" />
          <circle cx="160" cy="160" r="88" fill="none" stroke="#000000" strokeWidth="1" strokeOpacity="0.28" />
          <circle cx="160" cy="160" r="78" fill="none" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.22" />
        </>
      )}

      <circle cx="160" cy="160" r="68" fill="#1E293B" stroke="#64748B" strokeWidth="3" />
      <circle cx="160" cy="160" r="68" fill={`url(#${hubId})`} />

      {[0, 60, 120, 180, 240, 300].map((angle) => {
        const rad = (angle * Math.PI) / 180;
        const hx = 160 + 44 * Math.cos(rad);
        const hy = 160 + 44 * Math.sin(rad);
        return (
          <circle
            key={angle}
            cx={hx}
            cy={hy}
            r="10"
            fill="#0B0F19"
            stroke="#334155"
            strokeWidth="1.5"
          />
        );
      })}

      <circle cx="160" cy="160" r="24" fill="#0B0F19" stroke="#94A3B8" strokeWidth="3" />

      {!compact && (
        <>
          <rect
            x="108"
            y="248"
            width="104"
            height="20"
            rx="10"
            fill="rgba(15, 23, 42, 0.86)"
            stroke="#64748B"
            strokeWidth="1"
          />
          <text
            x="160"
            y="262"
            fill="#E2E8F0"
            fontFamily="'JetBrains Mono', monospace"
            fontSize="9"
            fontWeight="800"
            textAnchor="middle"
          >
            1.75mm • 1KG
          </text>
        </>
      )}
    </svg>
  );
};
