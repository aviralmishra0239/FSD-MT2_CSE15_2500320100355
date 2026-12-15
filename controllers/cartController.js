const Cart = require('../models/Cart');
const Product = require('../models/Product');

const isBlank = (value) => typeof value !== 'string' || !value.trim();

const isInvalidNumber = (value) =>
  value === undefined || value === null || value === '' || Number.isNaN(Number(value));

// POST /api/cart - Add a product to cart
exports.addToCart = async (req, res) => {
  try {
    const { userName, productId, quantity } = req.body;

    if (isBlank(userName) || isBlank(productId) || isInvalidNumber(quantity)) {
      return res.status(400).json({ message: 'userName, productId, and quantity are required' });
    }

    const parsedQuantity = Number(quantity);
    if (parsedQuantity <= 0) {
      return res.status(400).json({ message: 'Quantity must be greater than zero' });
    }

    const trimmedUserName = userName.trim();

    // Verify product exists & check availability
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product does not exist' });
    }
    if (product.stock < parsedQuantity) {
      return res.status(400).json({ message: `Insufficient stock. Available: ${product.stock}` });
    }

    // Check if item already exists in user's cart
    let cartItem = await Cart.findOne({ userName: trimmedUserName, productId });
    if (cartItem) {
      const newQty = cartItem.quantity + parsedQuantity;
      if (product.stock < newQty) {
        return res.status(400).json({ message: `Total quantity exceeds available stock (${product.stock})` });
      }
      cartItem.quantity = newQty;
      await cartItem.save();
      return res.status(200).json(cartItem);
    }

    cartItem = await Cart.create({
      userName: trimmedUserName,
      productId,
      quantity: parsedQuantity
    });
    res.status(201).json(cartItem);
  } catch (error) {
    if (error.name === 'CastError' || error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
};

// GET /api/cart/:userName - Retrieve cart items of a user
exports.getUserCart = async (req, res) => {
  try {
    const cartItems = await Cart.find({ userName: req.params.userName.trim() }).populate('productId');
    res.status(200).json(cartItems);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/cart/:id - Update product quantity
exports.updateCartQuantity = async (req, res) => {
  try {
    const { quantity } = req.body;
    if (isInvalidNumber(quantity) || Number(quantity) <= 0) {
      return res.status(400).json({ message: 'Quantity must be greater than zero' });
    }

    const parsedQuantity = Number(quantity);

    const cartItem = await Cart.findById(req.params.id);
    if (!cartItem) {
      return res.status(404).json({ message: 'Cart item not found' });
    }

    const product = await Product.findById(cartItem.productId);
    if (!product) {
      return res.status(404).json({ message: 'Associated product not found' });
    }
    if (product.stock < parsedQuantity) {
      return res.status(400).json({ message: `Insufficient stock. Available: ${product.stock}` });
    }

    cartItem.quantity = parsedQuantity;
    await cartItem.save();
    res.status(200).json(cartItem);
  } catch (error) {
    if (error.name === 'CastError' || error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/cart/:id - Remove an item from cart
exports.removeFromCart = async (req, res) => {
  try {
    const deletedItem = await Cart.findByIdAndDelete(req.params.id);
    if (!deletedItem) {
      return res.status(404).json({ message: 'Cart item not found' });
    }
    res.status(200).json({ message: 'Item removed from cart' });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid cart item ID' });
    }
    res.status(500).json({ message: error.message });
  }
};
