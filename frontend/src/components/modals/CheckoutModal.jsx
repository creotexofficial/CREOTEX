import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  QrCode,
  CreditCard,
  Building2,
  Banknote,
  Lock,
  ShieldCheck,
  CheckCircle,
  Printer,
  Truck,
  MapPin,
  Copy,
  Check,
  AlertCircle,
  Package,
  ChevronDown
} from 'lucide-react';
import { useCart } from '../../context/CartContext';

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal'
];

export const CheckoutModal = () => {
  const {
    isCheckoutOpen,
    closeCheckoutModal,
    checkoutStep,
    setCheckoutStep,
    total,
    gst,
    items,
    clearCart,
    createOrder,
    appliedCoupon,
    currentUser,
    storeSettings,
    openAuthModal,
    openTrackOrderModal
  } = useCart();

  const payCfg = storeSettings?.paymentSettings || {};
  const codLimit = Number(payCfg.codMaxAmount) || 0;
  const isCodOverLimit = codLimit > 0 && total > codLimit;
  const enabledMethods = [
    payCfg.upiEnabled !== false ? 'upi' : null,
    payCfg.cardEnabled !== false ? 'card' : null,
    payCfg.netbankingEnabled !== false ? 'netbanking' : null,
    payCfg.codEnabled !== false && !isCodOverLimit ? 'cod' : null
  ].filter(Boolean);

  const [formData, setFormData] = useState({
    name: currentUser?.name || '',
    email: currentUser?.email || '',
    phone: currentUser?.phone || '',
    address: currentUser?.address || '',
    landmark: '',
    city: currentUser?.city || '',
    state: currentUser?.state || '',
    pincode: currentUser?.pincode || '',
    gstin: ''
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [payMethod, setPayMethod] = useState('upi');
  const [orderId, setOrderId] = useState('');
  const [awbNumber, setAwbNumber] = useState('');
  const [confirmedRecipient, setConfirmedRecipient] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [copiedAwb, setCopiedAwb] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [isStateMenuOpen, setIsStateMenuOpen] = useState(false);
  const stateWrapperRef = useRef(null);

  useEffect(() => {
    if (enabledMethods.length > 0 && !enabledMethods.includes(payMethod)) {
      setPayMethod(enabledMethods[0]);
    }
  }, [enabledMethods.join(','), payMethod]);

  // Close compact state dropdown on outside click
  useEffect(() => {
    if (!isStateMenuOpen) return undefined;
    const handleOutside = (ev) => {
      if (stateWrapperRef.current && !stateWrapperRef.current.contains(ev.target)) {
        setIsStateMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isStateMenuOpen]);

  // Sync missing fields with currentUser when modal opens
  useEffect(() => {
    if (isCheckoutOpen && currentUser) {
      setFormData(prev => ({
        ...prev,
        name: prev.name || currentUser.name || '',
        email: prev.email || currentUser.email || '',
        phone: prev.phone || currentUser.phone || '',
        address: prev.address || currentUser.address || '',
        city: prev.city || currentUser.city || '',
        state: prev.state || currentUser.state || '',
        pincode: prev.pincode || currentUser.pincode || ''
      }));
    }
  }, [currentUser, isCheckoutOpen]);

  if (!isCheckoutOpen) return null;

  const validateAddressForm = (data) => {
    const errors = {};
    const name = String(data.name || '').trim();
    const email = String(data.email || '').trim();
    const phoneDigits = String(data.phone || '').replace(/\D/g, '');
    const address = String(data.address || '').trim();
    const city = String(data.city || '').trim();
    const state = String(data.state || '').trim();
    const pincode = String(data.pincode || '').trim();
    const gstin = String(data.gstin || '').trim().toUpperCase();

    if (name.length < 2) {
      errors.name = 'Please enter your full name (minimum 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please enter a valid email address for order receipt & tracking.';
    }
    if (phoneDigits.length < 10 || phoneDigits.length > 13) {
      errors.phone = 'Please enter a valid 10-digit mobile number.';
    }
    if (address.length < 8) {
      errors.address = 'Please enter complete house/lab, building, street & area address.';
    }
    if (city.length < 2) {
      errors.city = 'Please enter your city / town.';
    }
    if (state.length < 2) {
      errors.state = 'Please select or enter your state.';
    }
    if (!/^[1-9]\d{5}$/.test(pincode)) {
      errors.pincode = 'Please enter a valid 6-digit Indian PIN code.';
    }
    if (gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) {
      errors.gstin = 'GSTIN must be 15 valid alphanumeric characters (e.g. 29AAAAA0000A1Z5).';
    }
    return errors;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    let nextVal = value;
    if (name === 'pincode') {
      nextVal = value.replace(/\D/g, '').slice(0, 6);
    } else if (name === 'gstin') {
      nextVal = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15);
    }
    setFormData(prev => ({ ...prev, [name]: nextVal }));
    if (fieldErrors[name]) {
      setFieldErrors(prev => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (checkoutError) setCheckoutError('');
  };

  const handleProceedToPayment = (e) => {
    e.preventDefault();
    setCheckoutError('');
    const errors = validateAddressForm(formData);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setCheckoutError('Please complete all highlighted shipping & contact fields.');
      return;
    }
    setFieldErrors({});
    setCheckoutStep(2);
  };

  const handlePlaceOrder = async () => {
    if (isSubmitting) return;
    setCheckoutError('');

    const errors = validateAddressForm(formData);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setCheckoutError('Please complete all required shipping details first.');
      setCheckoutStep(1);
      return;
    }

    const generatedAwb = `BLUEDART-${Math.floor(10000000 + Math.random() * 90000000)}`;
    const fullAddress = [formData.address.trim(), formData.landmark.trim()]
      .filter(Boolean)
      .join(', ');

    setIsSubmitting(true);
    try {
      const created = await createOrder({
        customer: {
          name: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone.trim(),
          address: fullAddress,
          city: formData.city.trim(),
          state: formData.state.trim(),
          pincode: formData.pincode.trim()
        },
        gstin: formData.gstin.trim() || undefined,
        items: [...items],
        couponApplied: appliedCoupon?.code || null,
        paymentMethod:
          payMethod === 'upi'
            ? 'UPI (Google Pay)'
            : payMethod === 'card'
            ? 'Credit/Debit Card'
            : payMethod === 'cod'
            ? 'Cash on Delivery (COD)'
            : 'Net Banking',
        trackingNumber: generatedAwb,
        trackingCarrier: 'BlueDart Express'
      });

      const resolvedOrderId = created?.orderId || created?.id || `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
      const resolvedAwb = created?.trackingNumber || generatedAwb;
      setOrderId(resolvedOrderId);
      setAwbNumber(resolvedAwb);
      setConfirmedRecipient({
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        fullAddress,
        city: formData.city.trim(),
        state: formData.state.trim(),
        pincode: formData.pincode.trim()
      });
      setCheckoutStep(3);
    } catch (err) {
      setCheckoutError(err?.message || 'Unable to place order. Please check your details and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinishCheckout = () => {
    clearCart();
    closeCheckoutModal();
  };

  const handleCopyAwb = async () => {
    try {
      await navigator.clipboard.writeText(awbNumber);
      setCopiedAwb(true);
      setTimeout(() => setCopiedAwb(false), 1800);
    } catch {}
  };

  const errorTextStyle = {
    color: '#EF4444',
    fontSize: '0.73rem',
    fontWeight: 600,
    marginTop: '4px'
  };

  const inputStyleFor = (fieldName) =>
    fieldErrors[fieldName]
      ? { borderColor: '#EF4444', boxShadow: '0 0 0 2px rgba(239, 68, 68, 0.16)' }
      : undefined;

  const hasAuthToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('creotex_auth_token'));
  const isLoggedIn = Boolean(currentUser && hasAuthToken);

  return (
    <div
      className="modal-backdrop active"
      id="checkout-modal"
      onClick={(e) => {
        if (e.target.id === 'checkout-modal') closeCheckoutModal();
      }}
    >
      <div className="modal-card checkout-modal-card">
        <button
          className="modal-close-btn"
          onClick={closeCheckoutModal}
          style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          aria-label="Close checkout modal"
        >
          <X size={18} />
        </button>

        {!isLoggedIn ? (
          <div style={{ textAlign: 'center', padding: '24px 12px' }}>
            <Lock size={42} color="#F97316" style={{ marginBottom: '12px' }} />
            <h3 style={{ marginBottom: '8px' }}>Login Required to Place Order</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '18px' }}>
              You can keep items in your cart, and please sign in or create an account to continue to shipping &amp; payment.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => {
                closeCheckoutModal();
                openAuthModal('login');
              }}
            >
              Login / Sign Up to Order →
            </button>
          </div>
        ) : (
        <>

        {/* 3-Step Header Navigation */}
        <div className="checkout-steps-nav" id="checkout-steps-nav">
          <div
            className={`checkout-step-item ${checkoutStep >= 1 ? 'active' : ''} ${
              checkoutStep > 1 ? 'completed' : ''
            }`}
          >
            <span className="step-number">1</span>
            <span>Address</span>
          </div>
          <div
            className={`checkout-step-item ${checkoutStep >= 2 ? 'active' : ''} ${
              checkoutStep > 2 ? 'completed' : ''
            }`}
          >
            <span className="step-number">2</span>
            <span>Payout</span>
          </div>
          <div className={`checkout-step-item ${checkoutStep === 3 ? 'active' : ''}`}>
            <span className="step-number">3</span>
            <span>Record / Receipt</span>
          </div>
        </div>

        {/* Step 1: Complete Address & Validation */}
        {checkoutStep === 1 && (
          <form onSubmit={handleProceedToPayment} noValidate>
            <h3 style={{ marginBottom: '14px' }}>1. Shipping &amp; Maker Contact Details</h3>
            <div className="form-grid">
              <div>
                <label className="form-label">Full Name *</label>
                <input
                  type="text"
                  className="form-input"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  style={inputStyleFor('name')}
                  required
                />
                {fieldErrors.name && <div style={errorTextStyle}>{fieldErrors.name}</div>}
              </div>

              <div>
                <label className="form-label">Email Address (For Receipt &amp; Tracking) *</label>
                <input
                  type="email"
                  className="form-input"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  style={inputStyleFor('email')}
                  required
                />
                {fieldErrors.email && <div style={errorTextStyle}>{fieldErrors.email}</div>}
              </div>

              <div>
                <label className="form-label">Mobile Number (10 Digits) *</label>
                <input
                  type="tel"
                  className="form-input"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  style={inputStyleFor('phone')}
                  required
                />
                {fieldErrors.phone && <div style={errorTextStyle}>{fieldErrors.phone}</div>}
              </div>

              <div>
                <label className="form-label">PIN Code (6 Digits) *</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className="form-input"
                  name="pincode"
                  value={formData.pincode}
                  onChange={handleInputChange}
                  style={inputStyleFor('pincode')}
                  required
                />
                {fieldErrors.pincode && <div style={errorTextStyle}>{fieldErrors.pincode}</div>}
              </div>

              <div className="form-group-full">
                <label className="form-label">Complete Delivery Address (House/Flat/Lab, Street, Area) *</label>
                <input
                  type="text"
                  className="form-input"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  style={inputStyleFor('address')}
                  required
                />
                {fieldErrors.address && <div style={errorTextStyle}>{fieldErrors.address}</div>}
              </div>

              <div className="form-group-full">
                <label className="form-label">Landmark / Floor / Wing (Optional)</label>
                <input
                  type="text"
                  className="form-input"
                  name="landmark"
                  value={formData.landmark}
                  onChange={handleInputChange}
                />
              </div>

              <div>
                <label className="form-label">City *</label>
                <input
                  type="text"
                  className="form-input"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  style={inputStyleFor('city')}
                  required
                />
                {fieldErrors.city && <div style={errorTextStyle}>{fieldErrors.city}</div>}
              </div>

              <div ref={stateWrapperRef} style={{ position: 'relative', minWidth: 0 }}>
                <label className="form-label">State *</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    className="form-input"
                    name="state"
                    autoComplete="off"
                    value={formData.state}
                    onFocus={() => setIsStateMenuOpen(true)}
                    onChange={(e) => {
                      handleInputChange(e);
                      setIsStateMenuOpen(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setIsStateMenuOpen(false);
                        return;
                      }
                      if (e.key === 'Enter' && isStateMenuOpen) {
                        const q = formData.state.trim().toLowerCase();
                        const matches = q
                          ? INDIAN_STATES.filter((st) => st.toLowerCase().includes(q))
                          : INDIAN_STATES;
                        if (matches.length > 0) {
                          e.preventDefault();
                          setFormData(prev => ({ ...prev, state: matches[0] }));
                          setFieldErrors(prev => {
                            if (!prev.state) return prev;
                            const next = { ...prev };
                            delete next.state;
                            return next;
                          });
                          setIsStateMenuOpen(false);
                        }
                      }
                    }}
                    style={{ ...inputStyleFor('state'), paddingRight: '34px' }}
                    required
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Toggle state list"
                    onClick={() => setIsStateMenuOpen((prev) => !prev)}
                    style={{
                      position: 'absolute',
                      right: '8px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '2px'
                    }}
                  >
                    <ChevronDown size={15} />
                  </button>
                </div>
                {isStateMenuOpen && (() => {
                  const q = formData.state.trim().toLowerCase();
                  const filteredStates = q
                    ? INDIAN_STATES.filter((st) => st.toLowerCase().includes(q))
                    : INDIAN_STATES;
                  if (filteredStates.length === 0) return null;
                  return (
                    <div
                      role="listbox"
                      aria-label="Select State"
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        top: 'calc(100% + 4px)',
                        zIndex: 50,
                        maxHeight: '168px',
                        overflowY: 'auto',
                        background: 'var(--bg-card, #18181B)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px',
                        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.28)',
                        padding: '4px'
                      }}
                    >
                      {filteredStates.map((st) => {
                        const isSelected = formData.state.trim().toLowerCase() === st.toLowerCase();
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              setFormData(prev => ({ ...prev, state: st }));
                              setFieldErrors(prev => {
                                if (!prev.state) return prev;
                                const next = { ...prev };
                                delete next.state;
                                return next;
                              });
                              setIsStateMenuOpen(false);
                            }}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              padding: '6px 10px',
                              border: 'none',
                              borderRadius: '6px',
                              background: isSelected ? 'var(--primary-soft)' : 'transparent',
                              color: isSelected ? 'var(--primary)' : 'var(--text-primary)',
                              fontSize: '0.82rem',
                              fontWeight: isSelected ? 700 : 500,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}
                          >
                            {st}
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
                {fieldErrors.state && <div style={errorTextStyle}>{fieldErrors.state}</div>}
              </div>

              <div className="form-group-full">
                <label className="form-label">GSTIN (Optional for Business Invoice)</label>
                <input
                  type="text"
                  className="form-input"
                  name="gstin"
                  placeholder="29AAAAA0000A1Z5"
                  value={formData.gstin}
                  onChange={handleInputChange}
                  style={inputStyleFor('gstin')}
                />
                {fieldErrors.gstin && <div style={errorTextStyle}>{fieldErrors.gstin}</div>}
              </div>
            </div>

            {checkoutError && (
              <div
                style={{
                  marginTop: '12px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: 'rgba(239, 68, 68, 0.12)',
                  border: '1px solid rgba(239, 68, 68, 0.35)',
                  color: '#EF4444',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px'
                }}
              >
                <AlertCircle size={15} />
                <span>{checkoutError}</span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginTop: '18px' }}>
              <div>
                Order Total:{' '}
                <strong style={{ color: 'var(--primary)', fontSize: '1.1rem' }}>
                  ₹{total.toLocaleString('en-IN')}
                </strong>
              </div>
              <button type="submit" className="btn btn-primary btn-lg" style={{ flex: '1 1 auto', minWidth: '180px' }}>
                Proceed to Payout →
              </button>
            </div>
          </form>
        )}

        {/* Step 2: Payout */}
        {checkoutStep === 2 && (
          <div>
            <h3 style={{ marginBottom: '12px' }}>2. Choose Payout &amp; Payment Method</h3>

            {/* Verified Delivery Address Summary */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '10px',
                padding: '10px 12px',
                borderRadius: '10px',
                background: 'rgba(249, 115, 22, 0.08)',
                border: '1px solid rgba(249, 115, 22, 0.25)',
                marginBottom: '14px',
                fontSize: '0.78rem'
              }}
            >
              <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                <MapPin size={15} color="#F97316" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                    {formData.name} • {formData.phone} • {formData.email}
                  </div>
                  <div style={{ color: 'var(--text-secondary)', marginTop: '2px' }}>
                    {[formData.address, formData.landmark].filter(Boolean).join(', ')}, {formData.city}, {formData.state} - {formData.pincode}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutStep(1)}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(249, 115, 22, 0.45)',
                  color: '#F97316',
                  borderRadius: '6px',
                  padding: '3px 9px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  flexShrink: 0
                }}
              >
                Edit
              </button>
            </div>

            <div className="payment-options-grid">
              {payCfg.upiEnabled !== false && (
                <div
                  className={`payment-option-card ${payMethod === 'upi' ? 'selected' : ''}`}
                  onClick={() => setPayMethod('upi')}
                >
                  <input
                    type="radio"
                    name="pay-method"
                    checked={payMethod === 'upi'}
                    onChange={() => setPayMethod('upi')}
                  />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <QrCode size={15} color="#3B82F6" />
                      <strong>Instant UPI / QR</strong>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                      Google Pay, PhonePe, Paytm, BHIM
                    </div>
                  </div>
                </div>
              )}

              {payCfg.cardEnabled !== false && (
                <div
                  className={`payment-option-card ${payMethod === 'card' ? 'selected' : ''}`}
                  onClick={() => setPayMethod('card')}
                >
                  <input
                    type="radio"
                    name="pay-method"
                    checked={payMethod === 'card'}
                    onChange={() => setPayMethod('card')}
                  />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <CreditCard size={15} color="#10B981" />
                      <strong>Credit / Debit Cards</strong>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                      Visa, Mastercard, RuPay, Amex
                    </div>
                  </div>
                </div>
              )}

              {payCfg.netbankingEnabled !== false && (
                <div
                  className={`payment-option-card ${payMethod === 'netbanking' ? 'selected' : ''}`}
                  onClick={() => setPayMethod('netbanking')}
                >
                  <input
                    type="radio"
                    name="pay-method"
                    checked={payMethod === 'netbanking'}
                    onChange={() => setPayMethod('netbanking')}
                  />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Building2 size={15} color="#8B5CF6" />
                      <strong>NetBanking</strong>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                      HDFC, ICICI, SBI, Axis + 50 Banks
                    </div>
                  </div>
                </div>
              )}

              {payCfg.codEnabled !== false && (
                <div
                  className={`payment-option-card ${payMethod === 'cod' ? 'selected' : ''}`}
                  onClick={() => !isCodOverLimit && setPayMethod('cod')}
                  style={isCodOverLimit ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
                >
                  <input
                    type="radio"
                    name="pay-method"
                    checked={payMethod === 'cod'}
                    disabled={isCodOverLimit}
                    onChange={() => !isCodOverLimit && setPayMethod('cod')}
                  />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Banknote size={15} color="#F97316" />
                      <strong>Cash on Delivery</strong>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: isCodOverLimit ? '#EF4444' : 'var(--text-secondary)' }}>
                      {isCodOverLimit
                        ? `Unavailable above ₹${codLimit.toLocaleString('en-IN')}`
                        : 'Pay at your doorstep'}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Live Google Pay / UPI Merchant Details configured in Global Store Settings */}
            {payMethod === 'upi' && payCfg.upiId && (
              <div
                style={{
                  marginBottom: '14px',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid rgba(59, 130, 246, 0.35)',
                  background: 'rgba(59, 130, 246, 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px',
                  fontSize: '0.78rem'
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                    Pay to {payCfg.upiMerchantName || 'CreotexShop'} ({payCfg.upiId})
                  </div>
                  <div style={{ fontSize: '0.71rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Instant UPI via Google Pay, PhonePe, Paytm or BHIM
                  </div>
                </div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(payCfg.upiId).then(() => {
                        setCopiedUpi(true);
                        setTimeout(() => setCopiedUpi(false), 1800);
                      }).catch(() => {});
                    }}
                    style={{
                      padding: '4px 9px',
                      borderRadius: '6px',
                      border: '1px solid rgba(59, 130, 246, 0.4)',
                      background: 'transparent',
                      color: '#3B82F6',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    {copiedUpi ? <Check size={12} color="#10B981" /> : <Copy size={12} />}
                    <span>{copiedUpi ? 'Copied UPI' : 'Copy UPI ID'}</span>
                  </button>
                  <a
                    href={`upi://pay?pa=${encodeURIComponent(payCfg.upiId)}&pn=${encodeURIComponent(payCfg.upiMerchantName || 'CreotexShop')}&am=${encodeURIComponent(String(total))}&cu=INR`}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      background: '#2563EB',
                      color: '#FFFFFF',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      textDecoration: 'none'
                    }}
                  >
                    Open UPI App
                  </a>
                </div>
              </div>
            )}

            {payCfg.gatewayNote && (
              <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: '12px', textAlign: 'center' }}>
                {payCfg.gatewayNote}
              </div>
            )}

            <div className="blueprint-visual" style={{ textAlign: 'center', padding: '16px' }}>
              <div style={{ fontSize: '0.85rem', marginBottom: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', flexWrap: 'wrap' }}>
                <Lock size={14} color="#10B981" />
                <span>256-Bit SSL Encrypted &amp; Server-Verified Checkout</span>
                {payCfg.razorpayEnabled && payCfg.razorpayKeyId && (
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: '999px',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      background: 'rgba(59, 130, 246, 0.14)',
                      color: '#3B82F6'
                    }}
                  >
                    Razorpay {payCfg.razorpayMode === 'live' ? 'Live' : 'Test'}
                  </span>
                )}
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--primary)' }}>
                Total Payable: ₹{total.toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Includes 18% GST (₹{gst.gstAmount.toLocaleString('en-IN')}) • Free Express Delivery Included
              </div>
            </div>

            {checkoutError && (
              <div style={{
                marginTop: '12px',
                padding: '10px 14px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                color: '#ef4444',
                fontSize: '0.82rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '7px'
              }}>
                <AlertCircle size={15} />
                <span>{checkoutError}</span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginTop: '20px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={isSubmitting}
                onClick={() => setCheckoutStep(1)}
              >
                ← Back to Address
              </button>
              <button
                type="button"
                className="btn btn-accent btn-lg"
                disabled={isSubmitting}
                onClick={handlePlaceOrder}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  flex: '1 1 auto',
                  opacity: isSubmitting ? 0.7 : 1,
                  cursor: isSubmitting ? 'wait' : 'pointer'
                }}
              >
                <ShieldCheck size={16} />
                <span>
                  {isSubmitting
                    ? 'Confirming Order...'
                    : payMethod === 'cod'
                    ? 'Confirm Cash on Delivery Order'
                    : 'Pay & Confirm Order'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Record / Receipt & Live Tracking */}
        {checkoutStep === 3 && (
          <div style={{ textAlign: 'center', padding: '12px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
              <CheckCircle size={52} color="#16A34A" />
            </div>
            <h2 style={{ color: 'var(--primary)', marginBottom: '6px' }}>
              Order Record Confirmed Successfully!
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              Thank you for shopping at CreotexShop! Your items are queued for dispatch.
            </p>

            {/* 4-Stage Visual Order Tracking Progress */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '6px',
                margin: '16px 0',
                padding: '12px 10px',
                borderRadius: '10px',
                background: 'rgba(16, 185, 129, 0.06)',
                border: '1px solid rgba(16, 185, 129, 0.25)'
              }}
            >
              {[
                { label: 'Order Placed', done: true, active: false },
                { label: 'Processing', done: false, active: true },
                { label: 'Shipped', done: false, active: false },
                { label: 'Delivered', done: false, active: false }
              ].map((st) => (
                <div key={st.label} style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      margin: '0 auto 5px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      background: st.done ? '#16A34A' : st.active ? '#F97316' : 'var(--border-color)',
                      color: st.done || st.active ? '#FFFFFF' : 'var(--text-muted)'
                    }}
                  >
                    {st.done ? '✓' : st.active ? '●' : '•'}
                  </div>
                  <div
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: st.done || st.active ? 700 : 500,
                      color: st.done ? '#16A34A' : st.active ? 'var(--primary)' : 'var(--text-muted)'
                    }}
                  >
                    {st.label}
                  </div>
                </div>
              ))}
            </div>

            <div className="blueprint-card" style={{ margin: '14px 0 18px', textAlign: 'left' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px', fontWeight: 'bold', marginBottom: '10px' }}>
                <span>Order Record Number:</span>
                <span className="mono" style={{ color: 'var(--primary)', fontWeight: 900 }}>
                  {orderId}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginBottom: '6px', fontSize: '0.84rem' }}>
                <span>Tracking AWB (BlueDart Express):</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <span className="mono" style={{ fontWeight: 700 }}>{awbNumber}</span>
                  <button
                    type="button"
                    onClick={handleCopyAwb}
                    title="Copy AWB Number"
                    style={{
                      background: 'transparent',
                      border: '1px solid var(--border-color)',
                      borderRadius: '5px',
                      padding: '2px 6px',
                      cursor: 'pointer',
                      color: 'var(--text-secondary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px',
                      fontSize: '0.7rem'
                    }}
                  >
                    {copiedAwb ? <Check size={11} color="#10B981" /> : <Copy size={11} />}
                    <span>{copiedAwb ? 'Copied' : 'Copy'}</span>
                  </button>
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px', marginBottom: '6px', fontSize: '0.84rem' }}>
                <span>Recipient:</span>
                <span>
                  {(confirmedRecipient?.name || formData.name)} ({confirmedRecipient?.phone || formData.phone})
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px', marginBottom: '6px', fontSize: '0.84rem' }}>
                <span>Delivery Destination:</span>
                <span style={{ textAlign: 'right' }}>
                  {confirmedRecipient?.fullAddress || formData.address}, {confirmedRecipient?.city || formData.city}, {confirmedRecipient?.state || formData.state} - {confirmedRecipient?.pincode || formData.pincode}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px', marginBottom: '6px', fontSize: '0.84rem' }}>
                <span>Payment Status:</span>
                <span style={{ color: '#F97316', fontWeight: 'bold' }}>
                  {payMethod === 'cod'
                    ? 'Pending (Cash on Delivery - Pay upon arrival)'
                    : `Pending Verification (${payMethod.toUpperCase()})`}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px', fontSize: '0.84rem' }}>
                <span>Estimated Delivery:</span>
                <span>2-3 Business Days (Express Delivery)</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => openTrackOrderModal(orderId)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Truck size={15} />
                <span>Track Live Status</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => window.print()}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Printer size={15} />
                <span>Print Receipt</span>
              </button>
              <button type="button" className="btn btn-primary" onClick={handleFinishCheckout}>
                <Package size={15} style={{ marginRight: '5px' }} />
                Done &amp; Continue
              </button>
            </div>
          </div>
        )}
        </>
        )}
      </div>
    </div>
  );
};
