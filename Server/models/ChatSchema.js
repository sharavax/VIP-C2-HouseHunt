const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema({
  from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  to: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property' },
  content: { type: String, required: true, trim: true },
}, { timestamps: true });

chatSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  }
});

chatSchema.index({ from: 1, to: 1, createdAt: 1 });

module.exports = mongoose.model('Chat', chatSchema);
