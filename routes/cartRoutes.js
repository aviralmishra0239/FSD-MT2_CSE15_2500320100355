const express = require('express');
const router = express.Router();
const {
  addToCart,
  getUserCart,
  updateCartQuantity,
  removeFromCart
} = require('../controllers/cartController');

router.post('/', addToCart);
router.get('/:userName', getUserCart);
router.put('/:id', updateCartQuantity);
router.delete('/:id', removeFromCart);

module.exports = router;
