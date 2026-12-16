const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    title: {
      type: String,
      required: [true, 'Please provide property title'],
      trim: true,
      maxlength: 200
    },
    propertyType: {
      type: String,
      required: [true, 'Please select property type'],
      enum: ['House', 'Flat', 'Apartment', 'Villa', 'Room']
    },
    location: {
      type: String,
      required: [true, 'Please provide location address'],
      trim: true,
      maxlength: 200
    },
    city: {
      type: String,
      required: [true, 'Please provide city'],
      trim: true,
      maxlength: 200
    },
    price: {
      type: Number,
      required: [true, 'Please provide property price'],
      min: 0.01,
      max: 1e12
    },
    bedrooms: {
      type: Number,
      required: [true, 'Please provide number of bedrooms'],
      min: 0,
      max: 100,
      validate: {
        validator: Number.isInteger,
        message: 'Bedrooms must be a whole number'
      }
    },
    bathrooms: {
      type: Number,
      required: [true, 'Please provide number of bathrooms'],
      min: 0,
      max: 100,
      validate: {
        validator: Number.isInteger,
        message: 'Bathrooms must be a whole number'
      }
    },
    area: {
      type: Number,
      required: [true, 'Please provide area in square feet'],
      min: 0.01,
      max: 1e12
    },
    description: {
      type: String,
      required: [true, 'Please provide property description'],
      maxlength: 5000
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (images) => images.length <= 5,
        message: 'A property can have no more than 5 images'
      }
    },
    image: {
      type: String
    },
    purpose: {
      type: String,
      required: [true, 'Please select purpose (Sale or Rent)'],
      enum: ['Sale', 'Rent'],
      default: 'Sale'
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Approved'
    },
    isAvailable: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Property', propertySchema);
