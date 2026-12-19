import mongoose from 'mongoose';

const mediaAssetSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    url: {
      type: String,
      required: true
    },
    mimeType: {
      type: String,
      default: 'image/jpeg'
    },
    width: {
      type: Number,
      default: 0
    },
    height: {
      type: Number,
      default: 0
    },
    sizeBytes: {
      type: Number,
      default: 0
    },
    source: {
      type: String,
      default: 'Library'
    },
    colorName: {
      type: String,
      default: '',
      trim: true
    },
    hexCode: {
      type: String,
      default: '',
      trim: true
    }
  },
  {
    timestamps: true
  }
);

const MediaAsset = mongoose.model('MediaAsset', mediaAssetSchema);

export default MediaAsset;

