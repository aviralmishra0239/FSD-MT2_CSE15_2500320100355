const Product = require('../models/Product');
const { isBlank, isInvalidNumber, handleControllerError } = require('../utils/validators');

// POST /api/products - Add a new product
exports.createProduct = async (req, res) => {
  try {
    const { productName, category, price, stock, description } = req.body || {};

    if (isBlank(productName) || isBlank(category)) {
      return res.status(400).json({ message: 'productName and category are mandatory' });
    }
    if (isInvalidNumber(price) || Number(price) <= 0) {
      return res.status(400).json({ message: 'Price must be greater than zero' });
    }
    if (stock !== undefined && (isInvalidNumber(stock) || Number(stock) < 0)) {
      return res.status(400).json({ message: 'Stock cannot be negative' });
    }

    const product = await Product.create({
      productName: productName.trim(),
      category: category.trim(),
      price: Number(price),
      stock: stock !== undefined ? Number(stock) : 0,
      description
    });

    res.status(201).json(product);
  } catch (error) {
    handleControllerError(res, error);
  }
};

// GET /api/products - Retrieve all products
exports.getAllProducts = async (req, res) => {
  try {
    const products = await Product.find();
    res.status(200).json(products);
  } catch (error) {
    handleControllerError(res, error);
  }
};

// GET /api/products/:id - Retrieve product by ID
exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.status(200).json(product);
  } catch (error) {
    handleControllerError(res, error, 'Invalid product ID format');
  }
};

// PUT /api/products/:id - Update product details
exports.updateProduct = async (req, res) => {
  try {
    const { productName, category, price, stock, description } = req.body || {};
    const updates = {};

    if (productName !== undefined) {
      if (isBlank(productName)) {
        return res.status(400).json({ message: 'productName cannot be empty' });
      }
      updates.productName = productName.trim();
    }
    if (category !== undefined) {
      if (isBlank(category)) {
        return res.status(400).json({ message: 'category cannot be empty' });
      }
      updates.category = category.trim();
    }
    if (price !== undefined) {
      if (isInvalidNumber(price) || Number(price) <= 0) {
        return res.status(400).json({ message: 'Price must be greater than zero' });
      }
      updates.price = Number(price);
    }
    if (stock !== undefined) {
      if (isInvalidNumber(stock) || Number(stock) < 0) {
        return res.status(400).json({ message: 'Stock cannot be negative' });
      }
      updates.stock = Number(stock);
    }
    if (description !== undefined) {
      updates.description = description;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'At least one valid field is required to update' });
    }

    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    if (!updatedProduct) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.status(200).json(updatedProduct);
  } catch (error) {
    handleControllerError(res, error, 'Invalid product ID format');
  }
};

// DELETE /api/products/:id - Delete a product
exports.deleteProduct = async (req, res) => {
  try {
    const deletedProduct = await Product.findByIdAndDelete(req.params.id);
    if (!deletedProduct) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.status(200).json({ message: 'Product deleted successfully' });
  } catch (error) {
    handleControllerError(res, error, 'Invalid product ID format');
  }
};
