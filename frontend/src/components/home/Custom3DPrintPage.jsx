import React, { useState } from 'react';
import { UploadCloud, SlidersHorizontal, Zap, Package, ChevronDown } from 'lucide-react';
import { Header } from '../layout/Header';
import { MegaNav } from '../layout/MegaNav';
import { Footer } from '../layout/Footer';
import { MobileBottomNav } from '../layout/MobileBottomNav';
import { NeuralBackground } from '../layout/NeuralBackground';
import { Custom3DPrintSection } from './Custom3DPrintSection';

export const Custom3DPrintPage = () => {
  const [activeFaq, setActiveFaq] = useState(null);

  const toggleFaq = (idx) => {
    setActiveFaq(activeFaq === idx ? null : idx);
  };

  const FAQS = [
    {
      q: 'What 3D and 2D file formats are accepted?',
      a: 'We accept 3D CAD files (.STL, .3MF, .STEP, .STP) as well as 2D reference images (.JPG, .PNG, .WEBP, .BMP, .SVG) for custom manufacturing and lithophanes.'
    },
    {
      q: 'What is the dimensional tolerance and print quality?',
      a: 'Our high-end Bambu Lab X1-Carbon and Voron print farm achieves industrial tolerances within ±0.05mm to ±0.1mm. For micro-tolerance gears, our SLA UV Resin system operates at 0.025mm layer resolution.'
    },
    {
      q: 'Which material should I choose for robotics competition parts?',
      a: 'For high-impact gears and chassis plates, we recommend PLA+ or PETG Pro. For high-torque motor mounts and high-temperature environments, choose ABS Industrial. For drone arms and race brackets requiring maximum stiffness, Carbon Fiber PETG/Nylon (CF-15) is our championship choice. For tires and bumpers, TPU 95A flexible rubber is ideal.'
    },
    {
      q: 'How fast will my custom 3D printed parts be dispatched?',
      a: 'Standard orders are printed and dispatched within 24 to 48 hours. If you select our 24-Hour Rush Dispatch upgrade, your job jumps to the front of our print farm queue for same-day/next-day priority shipping.'
    },
    {
      q: 'Are my CAD design files kept confidential?',
      a: 'Yes, 100%. All uploaded 3D models and drawings are protected under strict Non-Disclosure Agreements (NDA). Your proprietary designs are never shared, publicly displayed, or reused.'
    }
  ];

  return (
    <>
      {/* Background canvas */}
      <NeuralBackground />

      <div className="creotex-app-root" style={{ position: 'relative', zIndex: 1 }}>
        {/* Header & Navigation */}
        <Header />
        <MegaNav />

        {/* Dedicated Page Main Content */}
        <main id="main-content" className="custom-3d-page-main" style={{ minHeight: '85vh', padding: '24px 0 80px' }}>
          <div className="container">
            {/* Core Interactive 3D Print Studio */}
            <Custom3DPrintSection hideHeader={false} />

            {/* 4-Step Production Workflow Strip */}
            <div className="custom-3d-workflow-card">
              <div className="c3d-workflow-head">
                <h3>How Creotex Custom 3D Printing Works</h3>
              </div>

              <div className="custom-3d-workflow-grid">
                <div className="c3d-workflow-step">
                  <div className="c3d-wf-icon-row">
                    <span className="c3d-wf-num">01</span>
                    <div className="c3d-wf-icon"><UploadCloud size={20} /></div>
                  </div>
                  <h4>Upload CAD or .3MF</h4>
                  <p>Drag &amp; drop any .STL, .3MF, .STEP model or 2D image.</p>
                </div>

                <div className="c3d-workflow-step">
                  <div className="c3d-wf-icon-row">
                    <span className="c3d-wf-num">02</span>
                    <div className="c3d-wf-icon"><SlidersHorizontal size={20} /></div>
                  </div>
                  <h4>Configure Material</h4>
                  <p>Pick engineering polymer (PLA, PETG, ABS, TPU, Carbon Fiber) &amp; color swatch.</p>
                </div>

                <div className="c3d-workflow-step">
                  <div className="c3d-wf-icon-row">
                    <span className="c3d-wf-num">03</span>
                    <div className="c3d-wf-icon"><Zap size={20} /></div>
                  </div>
                  <h4>Instant Precision Quote</h4>
                  <p>Real-time pricing from true mesh volume, .3MF metadata, infill &amp; supports.</p>
                </div>

                <div className="c3d-workflow-step">
                  <div className="c3d-wf-icon-row">
                    <span className="c3d-wf-num">04</span>
                    <div className="c3d-wf-icon green"><Package size={20} /></div>
                  </div>
                  <h4>Print &amp; Deliver</h4>
                  <p>Manufactured on Bambu Lab X1-C &amp; Voron print farm and shipped fast.</p>
                </div>
              </div>
            </div>

            {/* Technical FAQ Accordion */}
            <div className="c3d-faq-section">
              <div className="c3d-workflow-head">
                <h3>Frequently Asked Questions</h3>
              </div>

              <div className="c3d-faq-list">
                {FAQS.map((faq, idx) => {
                  const isOpen = activeFaq === idx;
                  return (
                    <div
                      key={idx}
                      className={`c3d-faq-item ${isOpen ? 'open' : ''}`}
                    >
                      <button
                        type="button"
                        className="custom-3d-faq-btn"
                        onClick={() => toggleFaq(idx)}
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          size={18}
                          style={{
                            color: '#F97316',
                            flexShrink: 0,
                            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform 0.2s ease'
                          }}
                        />
                      </button>

                      {isOpen && (
                        <div className="c3d-faq-answer">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </main>

        {/* Footer */}
        <Footer />

        <MobileBottomNav
          onOpenMore={(source) => {
            window.dispatchEvent(new CustomEvent('creotex:open-mobile-drawer', { detail: { source } }));
          }}
        />
      </div>
    </>
  );
};

export default Custom3DPrintPage;
