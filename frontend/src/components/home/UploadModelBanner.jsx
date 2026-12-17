import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useCart } from '../../context/CartContext';

export const UploadModelBanner = () => {
  const { navigateToCustom3DPrint } = useCart();

  return (
    <section
      className="upload-banner-section"
      id="upload-3d-model-banner"
      aria-label="Upload Your 3D Model for Professional 3D Prints"
    >
      <div className="container">
        <div className="upload-banner-outer">
          {/* Light, subtle snow drifts resting ON TOP of the banner's top border */}
          <svg
            className="upload-banner-top-snow"
            viewBox="0 0 1120 18"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="uploadBannerTopSnowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
                <stop offset="70%" stopColor="#E2E8F0" stopOpacity="0.58" />
                <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.18" />
              </linearGradient>
            </defs>
            <path
              d="M28,10 C55,4 85,9 118,5 C155,1 190,8 232,4 C268,1 298,7 318,9 L334,15 C382,10 425,15 478,11 C530,7 580,15 636,11 C690,7 742,15 786,15 L802,9 C835,5 875,9 920,4 C962,0 1005,8 1048,5 C1072,3 1084,7 1094,10 L1094,12 L802,12 L786,17 L334,17 L318,12 L28,12 Z"
              fill="url(#uploadBannerTopSnowGrad)"
            />
          </svg>

          <div
            className="upload-banner-frame"
            onClick={navigateToCustom3DPrint}
            role="region"
            aria-label="Custom 3D Printing Quote Banner"
          >
            {/* Glowing Chamfered Red Tech Border Overlay */}
            <svg
              className="upload-banner-border-svg"
              viewBox="0 0 1200 280"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="uploadBannerFrameGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="var(--primary, #EF4444)" stopOpacity="0.95" />
                  <stop offset="50%" stopColor="#FF3B3F" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="var(--primary, #EF4444)" stopOpacity="0.95" />
                </linearGradient>
              </defs>
              <polygon
                points="28,2 340,2 356,10 844,10 860,2 1172,2 1198,28 1198,252 1172,278 860,278 844,270 356,270 340,278 28,278 2,252 2,28"
                fill="none"
                stroke="url(#uploadBannerFrameGrad)"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

          {/* Right Studio Visual: 3D Printed Dragon, Castle & Gear */}
          <div className="upload-banner-media" aria-hidden="true">
            <img
              src="/hero/upload-3d-banner-models.jpg"
              alt=""
              className="upload-banner-img"
              loading="eager"
              decoding="async"
            />
            <div className="upload-banner-scrim" />
          </div>

          {/* Left Copy & CTA + Center-Left Glowing Cloud Upload Icon */}
          <div className="upload-banner-inner">
            <div className="upload-banner-copy">
              <h2 className="upload-banner-title">
                Upload Your
                <br />
                3D Model
              </h2>
              <p className="upload-banner-subtitle">
                Get Professional
                <br />
                3D Prints
              </p>
              <button
                type="button"
                className="upload-banner-cta"
                onClick={(e) => {
                  e.stopPropagation();
                  navigateToCustom3DPrint();
                }}
              >
                <span>Upload Now</span>
                <ArrowRight size={17} strokeWidth={2.5} aria-hidden="true" />
              </button>
            </div>

            <div className="upload-banner-cloud-wrap" aria-hidden="true">
              <svg
                className="upload-banner-cloud-svg"
                viewBox="0 0 140 110"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <linearGradient id="cloudStrokeGrad" x1="12" y1="95" x2="128" y2="18" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#8E96A4" stopOpacity="0.88" />
                    <stop offset="48%" stopColor="#EF4444" stopOpacity="0.96" />
                    <stop offset="100%" stopColor="#FF3B3F" stopOpacity="1" />
                  </linearGradient>
                  <linearGradient id="arrowStrokeGrad" x1="70" y1="92" x2="70" y2="42" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#9CA3AF" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#EF4444" stopOpacity="1" />
                  </linearGradient>
                </defs>
                <path
                  d="M40 88H103C117.359 88 129 76.3594 129 62C129 48.622 118.898 37.6063 105.913 36.161C101.608 20.5177 87.2913 9 70.25 9C50.2297 9 34 25.2297 34 45.25C34 46.197 34.0363 47.1355 34.1076 48.0643C22.2564 50.2194 13.25 60.5831 13.25 73.0625C13.25 81.3122 25.226 88 40 88Z"
                  stroke="url(#cloudStrokeGrad)"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M70 86V45M70 45L54 61M70 45L86 61"
                  stroke="url(#arrowStrokeGrad)"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default UploadModelBanner;
