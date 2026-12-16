const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Favorite = require('../models/Favorite');
const Property = require('../models/Property');
const { protect } = require('../middleware/auth');
const propertyImagePreview = require('../utils/propertyImagePreview');

// @route   POST /api/favorites/:propertyId
// @desc    Add property to favorites
// @access  Private
router.post('/:propertyId', protect, async (req, res) => {
  try {
    const { propertyId } = req.params;

    if (!mongoose.isValidObjectId(propertyId)) {
      return res.status(400).json({ message: 'Invalid property ID' });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    if (!property.isAvailable || property.status !== 'Approved') {
      return res.status(400).json({ message: 'This property is no longer available' });
    }

    if (property.owner.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot favorite your own property.' });
    }

    const existingFavorite = await Favorite.findOne({
      buyer: req.user._id,
      property: propertyId
    });

    if (existingFavorite) {
      return res.status(400).json({ message: 'Property is already in favorites' });
    }

    const favorite = new Favorite({
      buyer: req.user._id,
      property: propertyId
    });

    await favorite.save();
    const propertyStillAvailable = await Property.exists({
      _id: propertyId,
      isAvailable: true,
      status: 'Approved'
    });
    if (!propertyStillAvailable) {
      await Favorite.deleteOne({ _id: favorite._id, buyer: req.user._id });
      return res.status(400).json({ message: 'This property is no longer available' });
    }

    res.status(201).json({ message: 'Property added to favorites', favorite });
  } catch (error) {
    console.error('Error adding to favorites:', error.name);
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Property is already in favorites' });
    }
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid property ID' });
    }
    res.status(500).json({ message: 'Server error adding to favorites' });
  }
});

// @route   GET /api/favorites
// @desc   Get favorites of logged-in user
// @access Private
router.get('/', protect, async (req, res) => {
  try {
    const favorites = await Favorite.find({ buyer: req.user._id })
      .populate({
        path: 'property',
        populate: {
          path: 'owner',
          select: 'name'
        }
      })
      .sort({ createdAt: -1 });

    const orphanIds = favorites
      .filter((favorite) => favorite.property === null)
      .map((favorite) => favorite._id);
    if (orphanIds.length) {
      await Favorite.deleteMany({
        _id: { $in: orphanIds },
        buyer: req.user._id
      });
    }

    const validFavorites = favorites
      .filter((favorite) => favorite.property !== null)
      .map((favorite) => {
        const data = favorite.toObject();
        data.property = propertyImagePreview(data.property);
        return data;
      });

    res.json(validFavorites);
  } catch (error) {
    console.error('Error fetching favorites:', error.name);
    res.status(500).json({ message: 'Server error retrieving favorites' });
  }
});

// @route   DELETE /api/favorites/:propertyId
// @desc    Remove property from favorites
// @access  Private
router.delete('/:propertyId', protect, async (req, res) => {
  try {
    const { propertyId } = req.params;

    if (!mongoose.isValidObjectId(propertyId)) {
      return res.status(400).json({ message: 'Invalid property ID' });
    }

    const result = await Favorite.findOneAndDelete({
      buyer: req.user._id,
      property: propertyId
    });

    if (!result) {
      return res.status(404).json({ message: 'Favorite entry not found' });
    }

    res.json({ message: 'Property removed from favorites' });
  } catch (error) {
    console.error('Error removing favorite:', error.name);
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid property ID' });
    }
    res.status(500).json({ message: 'Server error removing favorite' });
  }
});

module.exports = router;
