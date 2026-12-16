const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Property = require('../models/Property');
const Favorite = require('../models/Favorite');
const Inquiry = require('../models/Inquiry');
const { protect, optionalProtect } = require('../middleware/auth');
const propertyImagePreview = require('../utils/propertyImagePreview');
const createPropertySnapshot = require('../utils/propertySnapshot');

const propertyTypes = Property.schema.path('propertyType').enumValues;
const propertyTextFields = ['title', 'description', 'city', 'location'];
const propertyNumberFields = ['price', 'area', 'bedrooms', 'bathrooms'];
const defaultPropertyImage = 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80';
const maxImageBytes = 1.2 * 1024 * 1024;
const maxCombinedImageDataLength = 9 * 1024 * 1024;

const validateImage = (image) => {
  if (typeof image !== 'string' || !image.trim()) return 'Each image must be a non-empty URL or image data';

  const dataMatch = image.match(/^data:image\/(?:jpeg|jpg|png|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/i);
  if (dataMatch) {
    const encodedData = dataMatch[1];
    const decodedData = Buffer.from(encodedData, 'base64');
    if (
      encodedData.length % 4 !== 0 ||
      decodedData.toString('base64') !== encodedData
    ) {
      return 'Image data must be valid base64';
    }
    if (decodedData.length > maxImageBytes) {
      return 'Each image data item must be no larger than 1.2 MB';
    }
    return null;
  }

  try {
    const url = new URL(image);
    if (!['http:', 'https:'].includes(url.protocol) || image.length > 2048) {
      return 'Each image must be a valid HTTP(S) URL or image data';
    }
  } catch {
    return 'Each image must be a valid HTTP(S) URL or image data';
  }
  return null;
};

const validatePropertyImages = (body) => {
  if (body.images === undefined && body.image === undefined) return null;
  const images = body.images === undefined ? [body.image] : body.images;
  if (!Array.isArray(images)) return 'Images must be provided as a list';
  if (images.length > 5) return 'A property can have no more than 5 images';

  let combinedDataLength = 0;
  for (const image of images) {
    const error = validateImage(image);
    if (error) return error;
    if (image.startsWith('data:image/')) combinedDataLength += image.length;
  }
  if (combinedDataLength > maxCombinedImageDataLength) {
    return 'Combined image data cannot exceed 9 MB';
  }
  return null;
};

const formatProperty = (property) => {
  const data = property.toObject ? property.toObject() : property;
  const images = Array.isArray(data.images) ? data.images.filter(Boolean) : [];
  return {
    ...data,
    images: images.length ? images : [data.image || defaultPropertyImage]
  };
};

const validateProperty = (body, partial = false) => {
  const hasField = (field) => Object.prototype.hasOwnProperty.call(body, field);

  if (!partial) {
    const requiredFields = [
      ...propertyTextFields,
      'propertyType',
      'purpose',
      ...propertyNumberFields
    ];
    const missingField = requiredFields.find((field) => !hasField(field));
    if (missingField) return `Please provide ${missingField}`;
  }

  for (const field of propertyTextFields) {
    if (hasField(field)) {
      if (typeof body[field] !== 'string' || !body[field].trim()) {
        return `${field} cannot be empty`;
      }
      if (body[field].trim().length > (field === 'description' ? 5000 : 200)) {
        return `${field} is too long`;
      }
    }
  }
  if (hasField('propertyType') && !propertyTypes.includes(body.propertyType)) {
    return `Choose a valid property type (${propertyTypes.join(', ')}).`;
  }
  if (hasField('purpose') && !['Sale', 'Rent'].includes(body.purpose)) {
    return 'Purpose must be Sale or Rent';
  }

  for (const field of propertyNumberFields) {
    if (!hasField(field)) continue;
    const value = body[field];
    const isBlankString = typeof value === 'string' && !value.trim();
    const number = isBlankString || value === null ? NaN : Number(value);
    if (!Number.isFinite(number)) return `${field} must be a valid number`;
    if (['price', 'area'].includes(field) && number <= 0) {
      return `${field} must be greater than zero`;
    }
    if (['bedrooms', 'bathrooms'].includes(field) && number < 0) {
      return `${field} cannot be negative`;
    }
    if (['bedrooms', 'bathrooms'].includes(field) && !Number.isInteger(number)) {
      return `${field} must be a whole number`;
    }
    if (['bedrooms', 'bathrooms'].includes(field) && number > 100) {
      return `${field} is too large`;
    }
    if (['price', 'area'].includes(field) && number > 1e12) {
      return `${field} is too large`;
    }
  }
  if (hasField('isAvailable') && typeof body.isAvailable !== 'boolean') {
    return 'isAvailable must be a boolean';
  }

  return validatePropertyImages(body);
};

const invalidId = (id) => !mongoose.isValidObjectId(id);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @route   GET /api/properties
// @desc    Get public properties with optional search and filters
// @access  Public
router.get('/', async (req, res) => {
  try {
    const {
      search,
      location,
      city,
      propertyType,
      minPrice,
      maxPrice,
      purpose,
      availableOnly,
      page: requestedPage = '1',
      limit: requestedLimit = '9',
      sort = 'newest'
    } = req.query;

    if (req.query.owner !== undefined) {
      return res.status(403).json({ message: 'Use the authenticated /api/properties/mine endpoint for your listings' });
    }

    for (const [field, value] of Object.entries({ search, location, city })) {
      if (value !== undefined && (typeof value !== 'string' || value.length > 100)) {
        return res.status(400).json({ message: `${field} must be 100 characters or fewer` });
      }
    }
    if (propertyType !== undefined && !['All', ...propertyTypes].includes(propertyType)) {
      return res.status(400).json({ message: 'Invalid property type filter' });
    }
    if (purpose !== undefined && !['All', 'Sale', 'Rent'].includes(purpose)) {
      return res.status(400).json({ message: 'Invalid purpose filter' });
    }
    if (availableOnly !== undefined && !['true', 'false'].includes(availableOnly)) {
      return res.status(400).json({ message: 'availableOnly must be true or false' });
    }

    for (const [field, value] of Object.entries({ minPrice, maxPrice })) {
      if (
        value !== undefined &&
        (typeof value !== 'string' || !value.trim() || !Number.isFinite(Number(value)))
      ) {
        return res.status(400).json({ message: `${field} must be a valid number` });
      }
    }
    if (minPrice !== undefined && maxPrice !== undefined && Number(minPrice) > Number(maxPrice)) {
      return res.status(400).json({ message: 'minPrice cannot be greater than maxPrice' });
    }

    if (typeof requestedPage !== 'string' || !/^\d+$/.test(requestedPage)) {
      return res.status(400).json({ message: 'Page must be a positive integer' });
    }
    const pageNumber = Number(requestedPage);
    if (typeof requestedLimit !== 'string' || !/^\d+$/.test(requestedLimit)) {
      return res.status(400).json({ message: 'Limit must be an integer between 1 and 100' });
    }
    const limitNumber = Number(requestedLimit);
    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
      return res.status(400).json({ message: 'Page must be a positive integer' });
    }
    if (!Number.isInteger(limitNumber) || limitNumber < 1 || limitNumber > 100) {
      return res.status(400).json({ message: 'Limit must be an integer between 1 and 100' });
    }
    const sortOptions = {
      newest: { createdAt: -1 },
      'price-low-high': { price: 1, createdAt: -1 },
      'price-high-low': { price: -1, createdAt: -1 }
    };
    if (!Object.prototype.hasOwnProperty.call(sortOptions, sort)) {
      return res.status(400).json({ message: 'Sort must be newest, price-low-high, or price-high-low' });
    }

    const query = { status: 'Approved' };
    if (availableOnly !== 'false') query.isAvailable = true;

    // Search query on title, location, or city
    if (search) {
      const escapedSearch = escapeRegex(search);
      query.$or = [
        { title: { $regex: escapedSearch, $options: 'i' } },
        { location: { $regex: escapedSearch, $options: 'i' } },
        { city: { $regex: escapedSearch, $options: 'i' } }
      ];
    }

    if (location) {
      query.location = { $regex: escapeRegex(location), $options: 'i' };
    }

    if (city) {
      query.city = { $regex: escapeRegex(city), $options: 'i' };
    }

    if (propertyType && propertyType !== 'All') {
      query.propertyType = propertyType;
    }

    if (purpose && purpose !== 'All') {
      query.purpose = purpose;
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice !== undefined) query.price.$gte = Number(minPrice);
      if (maxPrice !== undefined) query.price.$lte = Number(maxPrice);
    }

    const totalCount = await Property.countDocuments(query);
    const totalPages = Math.ceil(totalCount / limitNumber);
    const currentPage = !totalPages ? 1 : Math.min(pageNumber, totalPages);
    const propertiesQuery = Property.find(query)
      .slice('images', 1)
      .populate('owner', 'name')
      .sort(sortOptions[sort]);

    propertiesQuery.skip((currentPage - 1) * limitNumber).limit(limitNumber);

    const properties = await propertiesQuery;
    res.json({
      properties: properties.map(propertyImagePreview),
      totalCount,
      totalPages,
      page: currentPage,
      limit: limitNumber
    });
  } catch (error) {
    console.error('Error fetching properties:', error.name);
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid property filter' });
    }
    res.status(500).json({ message: 'Server error retrieving properties' });
  }
});

// @route   GET /api/properties/mine
// @desc    Get all properties owned by the authenticated user
// @access  Private
router.get('/mine', protect, async (req, res) => {
  try {
    const properties = await Property.find({ owner: req.user._id })
      .slice('images', 1)
      .populate('owner', 'name email phone')
      .sort({ createdAt: -1 });

    res.json({
      properties: properties.map(propertyImagePreview),
      totalCount: properties.length,
      totalPages: properties.length ? 1 : 0,
      page: 1,
      limit: properties.length || 9
    });
  } catch (error) {
    console.error("Error fetching user's properties:", error.name);
    res.status(500).json({ message: 'Server error retrieving your properties' });
  }
});

// @route   GET /api/properties/:id
// @desc    Get property by ID
// @access  Public
router.get('/:id', optionalProtect, async (req, res) => {
  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid property ID' });
  }
  try {
    const property = await Property.findById(req.params.id).populate('owner', 'name');

    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    const isOwner = req.user && property.owner &&
      property.owner._id.toString() === req.user._id.toString();
    if (property.status !== 'Approved') {
      if (!isOwner) {
        return res.status(404).json({ message: 'Property not found' });
      }
      const ownedProperty = await Property.findById(req.params.id).populate(
        'owner',
        'name email phone'
      );
      return res.json(formatProperty(ownedProperty));
    }

    res.json(formatProperty(property));
  } catch (error) {
    console.error('Error fetching property details:', error.name);
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid property ID' });
    }
    res.status(500).json({ message: 'Server error retrieving property details' });
  }
});

// @route   POST /api/properties
// @desc    Create a property listing
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
    const validationError = validateProperty(body);
    if (validationError) return res.status(400).json({ message: validationError });

    const {
      title,
      propertyType,
      location,
      city,
      price,
      bedrooms,
      bathrooms,
      area,
      description,
      images,
      image,
      purpose
    } = body;

    const property = new Property({
      owner: req.user._id,
      title,
      propertyType,
      location,
      city,
      price: Number(price),
      bedrooms: Number(bedrooms),
      bathrooms: Number(bathrooms),
      area: Number(area),
      description,
      images: images === undefined ? (image ? [image] : []) : images,
      image: images === undefined ? image : undefined,
      purpose,
      status: 'Approved',
      isAvailable: true
    });

    const savedProperty = await property.save();
    res.status(201).json(formatProperty(savedProperty));
  } catch (error) {
    console.error('Error creating property:', error.name);
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: 'Please provide valid property details' });
    }
    res.status(500).json({ message: 'Server error creating property' });
  }
});

// @route   PUT /api/properties/:id
// @desc   Update property details (owner only)
// @access Private
router.put('/:id', protect, async (req, res) => {
  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid property ID' });
  }
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    const isOwner = property.owner.toString() === req.user._id.toString();

    if (!isOwner) {
      return res.status(403).json({ message: 'You are not authorized to update this property' });
    }

    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
    const validationError = validateProperty(body, true);
    if (validationError) return res.status(400).json({ message: validationError });

    const {
      title,
      propertyType,
      location,
      city,
      price,
      bedrooms,
      bathrooms,
      area,
      description,
      images,
      image,
      purpose,
      isAvailable
    } = body;

    if (Object.prototype.hasOwnProperty.call(body, 'title')) property.title = title;
    if (Object.prototype.hasOwnProperty.call(body, 'propertyType')) property.propertyType = propertyType;
    if (Object.prototype.hasOwnProperty.call(body, 'location')) property.location = location;
    if (Object.prototype.hasOwnProperty.call(body, 'city')) property.city = city;
    if (price !== undefined) property.price = Number(price);
    if (bedrooms !== undefined) property.bedrooms = Number(bedrooms);
    if (bathrooms !== undefined) property.bathrooms = Number(bathrooms);
    if (area !== undefined) property.area = Number(area);
    if (Object.prototype.hasOwnProperty.call(body, 'description')) property.description = description;
    if (images !== undefined) {
      property.images = images;
      property.image = undefined;
    } else if (image !== undefined) {
      property.images = [];
      property.image = image;
    }
    if (Object.prototype.hasOwnProperty.call(body, 'purpose')) property.purpose = purpose;
    if (isAvailable !== undefined) property.isAvailable = isAvailable;

    const updated = await property.save();
    res.json(formatProperty(updated));
  } catch (error) {
    console.error('Error updating property:', error.name);
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: 'Please provide valid property details' });
    }
    res.status(500).json({ message: 'Server error updating property' });
  }
});

// @route   DELETE /api/properties/:id
// @desc   Delete property (owner only)
// @access Private
router.delete('/:id', protect, async (req, res) => {
  if (invalidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid property ID' });
  }
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    const isOwner = property.owner.toString() === req.user._id.toString();

    if (!isOwner) {
      return res.status(403).json({ message: 'You are not authorized to delete this property' });
    }

    const snapshot = createPropertySnapshot(property);
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    const supportsTransactions = Boolean(hello.setName || hello.msg === 'isdbgrid');

    if (supportsTransactions) {
      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          await Inquiry.updateMany(
            { property: property._id },
            { $set: { property: null, propertySnapshot: snapshot } },
            { session }
          );
          await Favorite.deleteMany({ property: property._id }, { session });
          const result = await Property.deleteOne(
            { _id: property._id, owner: req.user._id },
            { session }
          );
          if (!result.deletedCount) {
            const error = new Error('Property not found');
            error.status = 404;
            throw error;
          }
        });
      } finally {
        await session.endSession();
      }
    } else {
      await Property.updateOne(
        { _id: property._id, owner: req.user._id },
        { $set: { isAvailable: false } }
      );
      await Inquiry.updateMany(
        { property: property._id },
        { $set: { property: null, propertySnapshot: snapshot } }
      );
      await Favorite.deleteMany({ property: property._id });

      const deleted = await Property.findOneAndDelete({
        _id: property._id,
        owner: req.user._id
      });
      if (!deleted) {
        return res.status(404).json({ message: 'Property not found' });
      }

      await Inquiry.updateMany(
        { property: property._id },
        { $set: { property: null, propertySnapshot: snapshot } }
      );
    }

    res.json({ message: 'Property deleted successfully' });
  } catch (error) {
    console.error('Error deleting property:', error.name);
    if (error.status === 404) {
      return res.status(404).json({ message: error.message });
    }
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid property ID' });
    }
    res.status(500).json({ message: 'Server error deleting property' });
  }
});

module.exports = router;
