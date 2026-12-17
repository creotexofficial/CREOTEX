import React from 'react';
import { Gem, Truck, Headphones, ShieldCheck } from 'lucide-react';

const TRUST_FEATURES = [
  {
    id: 'quality',
    Icon: Gem,
    title: 'Premium Quality',
    desc: '±0.02mm laser-verified precision'
  },
  {
    id: 'shipping',
    Icon: Truck,
    title: 'Fast Shipping',
    desc: 'Express dispatch on orders ₹999+'
  },
  {
    id: 'support',
    Icon: Headphones,
    title: 'Expert Support',
    desc: '24/7 3D printing specialists'
  },
  {
    id: 'payment',
    Icon: ShieldCheck,
    title: 'Secure Payment',
    desc: 'UPI, cards & COD checkout'
  }
];

export const ValueStrip = () => {
  return (
    <section className="features-strip-section" aria-label="Store Trust Features">
      <div className="container">
        <div className="features-grid">
          {TRUST_FEATURES.map(({ id, Icon, title, desc }) => (
            <div key={id} className="feature-item">
              <div className="feature-icon-box" aria-hidden="true">
                <Icon size={21} strokeWidth={2} />
              </div>
              <div className="feature-info">
                <h5>{title}</h5>
                <p>{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ValueStrip;
