// Centralized Google Ads configuration for Hero left & right side ad boxes.
// Paste your Google AdSense publisher/slot IDs or direct ad link below when ready.
export const GOOGLE_ADS_CONFIG = {
  enabled: true,
  adsenseClientId: 'ca-pub-8935515856693513',
  slots: {
    left: {
      slotId: '8060164160', // creotex-1
      format: 'auto',
      fullWidthResponsive: true,
      adLink: '',      // Optional direct ad URL if not using AdSense slotId
      imageUrl: '',    // Optional banner image URL for direct adLink
      alt: 'Google Ad Left'
    },
    right: {
      slotId: '1047519909', // createx-2
      format: 'auto',
      fullWidthResponsive: true,
      adLink: '',      // Optional direct ad URL if not using AdSense slotId
      imageUrl: '',    // Optional banner image URL for direct adLink
      alt: 'Google Ad Right'
    }
  }
};
