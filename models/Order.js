const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  userName: {
    type: String,
    required: [true, 'User name is mandatory'],
    trim: true
  },
  products: [
    {
      productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
      },
      productName: String,
      price: Number,
      quantity: {
        type: Number,
        required: true,
        min: 1
      }
    }
  ],
  totalAmount: {
    type: Number,
    required: true
  },
  orderStatus: {
    type: String,
    enum: ['Placed', 'Shipped', 'Delivered'],
    default: 'Placed'
  },
  orderDate: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Order', orderSchema);
