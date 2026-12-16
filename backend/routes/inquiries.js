const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Inquiry = require('../models/Inquiry');
const Property = require('../models/Property');
const { protect } = require('../middleware/auth');
const propertyImagePreview = require('../utils/propertyImagePreview');
const createPropertySnapshot = require('../utils/propertySnapshot');

// @route   POST /api/inquiries
// @desc    Submit an inquiry for a property
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
    const { propertyId, message } = body;

    if (!mongoose.isValidObjectId(propertyId)) {
      return res.status(400).json({ message: 'A valid property ID is required' });
    }
    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ message: 'Inquiry message cannot be empty' });
    }
    if (message.trim().length > 1000) {
      return res.status(400).json({ message: 'Inquiry message cannot exceed 1000 characters' });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    if (!property.isAvailable || property.status !== 'Approved') {
      return res.status(400).json({ message: 'This property is no longer available' });
    }

    if (property.owner.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot send an inquiry about your own property.' });
    }

    const existingInquiry = await Inquiry.exists({
      buyer: req.user._id,
      property: propertyId,
      status: { $in: ['Pending', 'Contacted'] }
    });
    if (existingInquiry) {
      return res.status(400).json({ message: 'You already have an active inquiry for this property' });
    }

    const inquiry = new Inquiry({
      buyer: req.user._id,
      owner: property.owner,
      property: propertyId,
      message: message.trim(),
      status: 'Pending'
    });

    const savedInquiry = await inquiry.save();
    const propertyStillAvailable = await Property.exists({
      _id: propertyId,
      isAvailable: true,
      status: 'Approved'
    });
    if (!propertyStillAvailable) {
      savedInquiry.property = null;
      savedInquiry.propertySnapshot = createPropertySnapshot(property);
      await savedInquiry.save();
    }
    res.status(201).json(savedInquiry);
  } catch (error) {
    console.error('Error submitting inquiry:', error.name);
    if (error.name === 'CastError' || error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Please provide valid inquiry details' });
    }
    res.status(500).json({ message: 'Server error submitting inquiry' });
  }
});

// @route   GET /api/inquiries/my
// @desc    Get inquiries sent by the logged-in user
// @access  Private
router.get('/my', protect, async (req, res) => {
  try {
    const inquiries = await Inquiry.find({ buyer: req.user._id })
      .populate('property', 'title location city price image images propertyType')
      .populate('owner', 'name email phone')
      .populate('replies.sender', 'name')
      .sort({ createdAt: -1 });

    res.json(inquiries.map((inquiry) => {
      const data = inquiry.toObject();
      data.property = propertyImagePreview(data.property);
      return data;
    }));
  } catch (error) {
    console.error('Error fetching sent inquiries:', error.name);
    res.status(500).json({ message: 'Server error retrieving your inquiries' });
  }
});

// @route   GET /api/inquiries/received
// @desc    Get inquiries received by the logged-in user
// @access  Private
router.get('/received', protect, async (req, res) => {
  try {
    const inquiries = await Inquiry.find({ owner: req.user._id })
      .populate('property', 'title location city price image images propertyType')
      .populate('buyer', 'name email phone')
      .populate('replies.sender', 'name')
      .sort({ createdAt: -1 });

    res.json(inquiries.map((inquiry) => {
      const data = inquiry.toObject();
      data.property = propertyImagePreview(data.property);
      return data;
    }));
  } catch (error) {
    console.error('Error fetching received inquiries:', error.name);
    res.status(500).json({ message: 'Server error retrieving received inquiries' });
  }
});

// @route   POST /api/inquiries/:id/replies
// @desc    Add a reply to an inquiry conversation
// @access  Private (inquiry buyer or property owner)
router.post('/:id/replies', protect, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid inquiry ID' });
  }

  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
    const { message } = body;
    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ message: 'Reply message cannot be empty' });
    }
    if (message.trim().length > 1000) {
      return res.status(400).json({ message: 'Reply cannot exceed 1000 characters' });
    }

    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) {
      return res.status(404).json({ message: 'Inquiry not found' });
    }

    const senderId = req.user._id.toString();
    const isBuyer = inquiry.buyer.toString() === senderId;
    const isOwner = inquiry.owner.toString() === senderId;
    if (!isBuyer && !isOwner) {
      return res.status(403).json({ message: 'Only the inquiry participants can reply' });
    }
    if (inquiry.status === 'Closed') {
      return res.status(400).json({ message: 'This inquiry is closed and cannot receive replies' });
    }

    inquiry.replies.push({ sender: req.user._id, message: message.trim() });
    if (isOwner && inquiry.status === 'Pending') {
      inquiry.status = 'Contacted';
    }

    await inquiry.save();
    await inquiry.populate('replies.sender', 'name');
    res.json(inquiry);
  } catch (error) {
    console.error('Error replying to inquiry:', error.name);
    if (error.name === 'CastError' || error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Please provide valid inquiry details' });
    }
    res.status(500).json({ message: 'Server error replying to inquiry' });
  }
});

// @route   PUT /api/inquiries/:id
// @desc   Update inquiry status for the logged-in user's property
// @access Private
router.put('/:id', protect, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid inquiry ID' });
  }
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
    const { status } = body;
    if (!['Pending', 'Contacted', 'Closed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }

    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) {
      return res.status(404).json({ message: 'Inquiry not found' });
    }

    if (inquiry.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only update inquiries on your own properties.' });
    }

    inquiry.status = status;
    const updatedInquiry = await inquiry.save();

    res.json(updatedInquiry);
  } catch (error) {
    console.error('Error updating inquiry status:', error.name);
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid inquiry ID' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Please provide valid inquiry details' });
    }
    res.status(500).json({ message: 'Server error updating inquiry' });
  }
});

module.exports = router;
