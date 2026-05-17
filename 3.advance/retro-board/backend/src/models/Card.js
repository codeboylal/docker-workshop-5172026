const mongoose = require('mongoose');

const cardSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: [true, 'Card content is required'],
      trim: true,
      maxlength: [300, 'Card content cannot exceed 300 characters'],
    },
    category: {
      type: String,
      enum: {
        values: ['went-well', 'improve', 'action'],
        message: 'Category must be went-well, improve, or action',
      },
      required: [true, 'Category is required'],
    },
  },
  {
    timestamps: true, // auto-adds createdAt and updatedAt fields
  }
);

module.exports = mongoose.model('Card', cardSchema);
