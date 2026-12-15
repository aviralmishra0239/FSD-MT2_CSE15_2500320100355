const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');

const isBlank = (value) => typeof value !== 'string' || !value.trim();

const isInvalidNumber = (value) =>
  value === undefined || value === null || value === '' || Number.isNaN(Number(value));

// POST /api/orders - Place a new order
exports.placeOrder = async (req, res) => {
  try {
    const { userName, products } = req.body;

    if (isBlank(userName) || !Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ message: 'userName and a non-empty products array are required' });
    }

    const trimmedUserName = userName.trim();
    let totalAmount = 0;
    const orderProducts = [];
    const totalRequestedByProduct = new Map();

    // 1. Verify availability and calculate dynamic total
    for (const item of products) {
      if (!item || isBlank(item.productId)) {
        return res.status(400).json({ message: 'Each order item must include a valid productId' });
      }
      if (isInvalidNumber(item.quantity) || Number(item.quantity) <= 0) {
        return res.status(400).json({ message: 'Quantity must be greater than zero' });
      }

      const parsedQuantity = Number(item.quantity);
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ message: `Product not found: ${item.productId}` });
      }

      const key = String(product._id);
      const cumulativeQty = (totalRequestedByProduct.get(key) || 0) + parsedQuantity;
      if (product.stock < cumulativeQty) {
        return res.status(400).json({
          message: `Insufficient stock for ${product.productName}. Available: ${product.stock}`
        });
      }
      totalRequestedByProduct.set(key, cumulativeQty);

      totalAmount += product.price * parsedQuantity;
      orderProducts.push({
        productId: product._id,
        productName: product.productName,
        price: product.price,
        quantity: parsedQuantity
      });
    }

    // 2. Create order (default orderStatus is 'Placed')
    const order = await Order.create({
      userName: trimmedUserName,
      products: orderProducts,
      totalAmount,
      orderStatus: 'Placed'
    });

    // 3. Reduce product stock after successful order placement
    for (const [productId, quantity] of totalRequestedByProduct.entries()) {
      await Product.findByIdAndUpdate(productId, {
        $inc: { stock: -quantity }
      });
    }

    // 4. Clear user's cart after order placement
    await Cart.deleteMany({ userName: trimmedUserName });

    res.status(201).json(order);
  } catch (error) {
    if (error.name === 'CastError' || error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
};

// GET /api/orders - Retrieve all orders
exports.getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find().sort({ orderDate: -1 });
    res.status(200).json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/orders/:id - Retrieve order by ID
exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    res.status(200).json(order);
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid order ID format' });
    }
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/orders/:id/status - Update order status
exports.updateOrderStatus = async (req, res) => {
  try {
    const { orderStatus } = req.body;
    const allowedStatuses = ['Shipped', 'Delivered'];

    if (!allowedStatuses.includes(orderStatus)) {
      return res.status(400).json({
        message: "Invalid status. Status can only be updated to 'Shipped' or 'Delivered'"
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { orderStatus },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    res.status(200).json(order);
  } catch (error) {
    if (error.name === 'CastError' || error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
};
