import mongoose from 'mongoose';

const storeSettingsSchema = new mongoose.Schema(
  {
    storeName: {
      type: String,
      default: 'CreotexShop Robotics & Maker Superstore'
    },
    storeTagline: {
      type: String,
      default: 'High-Performance Robotics Kits, Motors, Drivers & Prototyping Gear'
    },
    contactEmail: {
      type: String,
      default: 'admin@creotex.in'
    },
    supportPhone: {
      type: String,
      default: '+91 80 4912 8800'
    },
    gstRate: {
      type: Number,
      default: 18
    },
    freeShippingThreshold: {
      type: Number,
      default: 999
    },
    standardShippingCost: {
      type: Number,
      default: 79
    },
    currencySymbol: {
      type: String,
      default: '₹'
    },
    announcementBanner: {
      type: String,
      default: 'Free Express Shipping on all 3D Filament Spools & Print Orders over ₹999 across India!'
    },
    bannerActive: {
      type: Boolean,
      default: true
    },
    maintenanceMode: {
      type: Boolean,
      default: false
    },
    navbarCategories: {
      type: [mongoose.Schema.Types.Mixed],
      default: undefined
    },
    navbarSettings: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined
    },
    heroSlides: {
      type: [mongoose.Schema.Types.Mixed],
      default: undefined
    },
    heroSideBanners: {
      type: [mongoose.Schema.Types.Mixed],
      default: undefined
    },
    filamentSubcategories: {
      type: [mongoose.Schema.Types.Mixed],
      default: undefined
    },
    flashDealsSettings: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined
    },
    filamentSectionSettings: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined
    },
    custom3dStudioSettings: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined
    },
    paymentSettings: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined
    },
    keepAliveSettings: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined
    },
    storefrontAccentTheme: {
      type: String,
      default: 'crimson'
    },
    storefrontVersion: {
      type: Number,
      default: 1
    }
  },
  {
    timestamps: true
  }
);

storeSettingsSchema.statics.bumpStorefrontVersion = async function () {
  const updated = await this.findOneAndUpdate(
    {},
    { $inc: { storefrontVersion: 1 } },
    { new: true, projection: { storefrontVersion: 1 } }
  ).lean();
  return updated?.storefrontVersion ?? null;
};

const StoreSettings = mongoose.model('StoreSettings', storeSettingsSchema);

export default StoreSettings;
