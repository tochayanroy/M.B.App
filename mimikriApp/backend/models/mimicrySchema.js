const mongoose = require('mongoose');

const mimicrySchema = new mongoose.Schema({
 thumbnail: {
    type: String,
    default: ''
  },
  mediaType: {
    type: String,
    enum: ['photo', 'video', 'audio'],
    required: true
  },
  mediaUrl: {
    type: String,
    required: true
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  likesCount: {
    type: Number,
    default: 0
  }
});

module.exports = mongoose.model('Mimicry', mimicrySchema);