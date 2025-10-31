const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const Mimicry = require('../models/mimicrySchema');
const User = require('../models/userSchema');
const bcrypt = require('bcryptjs');
const passport = require('passport');

const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/')
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// File filter for media types
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    file.mediaType = 'photo';
    cb(null, true);
  } else if (file.mimetype.startsWith('video/')) {
    file.mediaType = 'video';
    cb(null, true);
  } else if (file.mimetype.startsWith('audio/')) {
    file.mediaType = 'audio';
    cb(null, true);
  } else {
    cb(new Error('Only image, video, and audio files are allowed!'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  }
});

// Get all mimicries
router.get('/', async (req, res) => {
  try {
    const mimicries = await Mimicry.find()
      .populate('uploadedBy', 'username email') // Adjust fields as needed
      .populate('likes', 'username') // Adjust fields as needed
      .sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      data: mimicries
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching mimicries',
      error: error.message
    });
  }
});

// Get single mimicry by ID
router.get('/:id', async (req, res) => {
  try {
    const mimicry = await Mimicry.findById(req.params.id)
      .populate('uploadedBy', 'username email')
      .populate('likes', 'username');
    
    if (!mimicry) {
      return res.status(404).json({
        success: false,
        message: 'Mimicry not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: mimicry
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching mimicry',
      error: error.message
    });
  }
});

// Create new mimicry with file upload
router.post('/', passport.authenticate('jwt', { session: false }), upload.single('media'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Media file is required'
      });
    }

    const mimicry = new Mimicry({
      thumbnail: req.file.mediaType === 'video' ? '' : req.file.path,
      mediaType: req.file.mediaType,
      mediaUrl: req.file.path,
      uploadedBy: req.user
    });

    const savedMimicry = await mimicry.save();
    
    res.status(201).json({
      success: true,
      message: 'Mimicry created successfully',
      data: savedMimicry
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating mimicry',
      error: error.message
    });
  }
});

// Update mimicry
router.put('/:id', async (req, res) => {
  try {
    const mimicry = await Mimicry.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!mimicry) {
      return res.status(404).json({
        success: false,
        message: 'Mimicry not found'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Mimicry updated successfully',
      data: mimicry
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating mimicry',
      error: error.message
    });
  }
});

// Like a mimicry
router.post('/:id/like', async (req, res) => {
  try {
    const mimicry = await Mimicry.findById(req.params.id);
    
    if (!mimicry) {
      return res.status(404).json({
        success: false,
        message: 'Mimicry not found'
      });
    }

    const userId = req.body.userId; // Send userId in request body
    
    // Check if user already liked
    if (mimicry.likes.includes(userId)) {
      return res.status(400).json({
        success: false,
        message: 'You already liked this mimicry'
      });
    }

    mimicry.likes.push(userId);
    mimicry.likesCount = mimicry.likes.length;
    await mimicry.save();

    res.status(200).json({
      success: true,
      message: 'Mimicry liked successfully',
      data: mimicry
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error liking mimicry',
      error: error.message
    });
  }
});

// Unlike a mimicry
router.post('/:id/unlike', async (req, res) => {
  try {
    const mimicry = await Mimicry.findById(req.params.id);
    
    if (!mimicry) {
      return res.status(404).json({
        success: false,
        message: 'Mimicry not found'
      });
    }

    const userId = req.body.userId;
    
    mimicry.likes = mimicry.likes.filter(like => like.toString() !== userId);
    mimicry.likesCount = mimicry.likes.length;
    await mimicry.save();

    res.status(200).json({
      success: true,
      message: 'Mimicry unliked successfully',
      data: mimicry
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error unliking mimicry',
      error: error.message
    });
  }
});

// Delete mimicry
router.delete('/:id', async (req, res) => {
  try {
    const mimicry = await Mimicry.findByIdAndDelete(req.params.id);
    
    if (!mimicry) {
      return res.status(404).json({
        success: false,
        message: 'Mimicry not found'
      });
    }
    
    res.status(200).json({
      success: true,
      message: 'Mimicry deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting mimicry',
      error: error.message
    });
  }
});

module.exports = router;