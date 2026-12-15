# E-Commerce Management System Backend API

RESTful backend API built with **Node.js**, **Express.js**, and **MongoDB (Mongoose)** for managing products, shopping carts, and orders.

## Project Structure

```text
├── config/
│   └── db.js                  # MongoDB connection setup
├── controllers/
│   ├── productController.js   # Module 1: Product CRUD handlers
│   ├── cartController.js      # Module 2: Shopping cart handlers
│   └── orderController.js     # Module 3: Order placement & status handlers
├── middleware/
│   └── errorMiddleware.js     # Module 4: 404 & centralized error middleware
├── models/
│   ├── Product.js             # Product schema
│   ├── Cart.js                # Cart schema (references Product)
│   └── Order.js               # Order schema
├── routes/
│   ├── productRoutes.js       # /api/products routes
│   ├── cartRoutes.js          # /api/cart routes
│   └── orderRoutes.js         # /api/orders routes
├── tests/
│   └── api.test.js            # Automated API & error-handling tests
├── utils/
│   └── validators.js          # Shared input validators & error mapper
├── postman_collection.json    # Postman v2.1 collection for all endpoints
├── package.json
└── server.js                  # Express app entry point
```

## Setup & Running

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/ecommerce_mt2
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Run automated tests:
   ```bash
   npm test
   ```

## API Endpoints

### Module 1: Product Management (`/api/products`)
| Method | Endpoint | Description | Status Codes |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/products` | Add a new product | `201`, `400`, `500` |
| `GET` | `/api/products` | Retrieve all products | `200`, `500` |
| `GET` | `/api/products/:id` | Retrieve product by ID | `200`, `400`, `404`, `500` |
| `PUT` | `/api/products/:id` | Update product details | `200`, `400`, `404`, `500` |
| `DELETE` | `/api/products/:id` | Delete a product | `200`, `400`, `404`, `500` |

### Module 2: Shopping Cart Management (`/api/cart`)
| Method | Endpoint | Description | Status Codes |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/cart` | Add a product to cart | `200`, `201`, `400`, `404`, `500` |
| `GET` | `/api/cart/:userName` | Retrieve cart items of a user | `200`, `500` |
| `PUT` | `/api/cart/:id` | Update product quantity | `200`, `400`, `404`, `500` |
| `DELETE` | `/api/cart/:id` | Remove an item from cart | `200`, `400`, `404`, `500` |

### Module 3: Order Management (`/api/orders`)
| Method | Endpoint | Description | Status Codes |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/orders` | Place a new order | `201`, `400`, `404`, `500` |
| `GET` | `/api/orders` | Retrieve all orders | `200`, `500` |
| `GET` | `/api/orders/:id` | Retrieve order by ID | `200`, `400`, `404`, `500` |
| `PUT` | `/api/orders/:id/status` | Update order status (`Shipped` / `Delivered`) | `200`, `400`, `404`, `500` |

## Postman Testing

Import `postman_collection.json` into Postman, ensure the server and MongoDB are running, and execute the requests under Modules 1–3 (`baseUrl` defaults to `http://localhost:5000`).
