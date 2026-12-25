import { Router } from 'express';
import multer from 'multer';
import * as auth from '../controllers/auth.js';
import * as cat from '../controllers/catalog.js';
import * as shop from '../controllers/shop.js';
import * as admin from '../controllers/admin.js';
import { requireAuth, requireAdmin, authLimiter } from '../middleware/index.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
export const api = Router();

api.post('/auth/register', authLimiter, auth.register);
api.post('/auth/login', authLimiter, auth.login);
api.post('/auth/logout', auth.logout);
api.get('/auth/me', requireAuth, auth.me);
api.post('/auth/forgot-password', authLimiter, auth.forgotPassword);
api.post('/auth/reset-password', authLimiter, auth.resetPassword);
api.put('/auth/profile', requireAuth, auth.updateProfile);
api.put('/auth/password', requireAuth, authLimiter, auth.changePassword);

api.get('/products', cat.getProducts);
api.get('/products/:id', cat.getProduct);
api.post('/products', requireAdmin, cat.createProduct);
api.put('/products/:id', requireAdmin, cat.updateProduct);
api.delete('/products/:id', requireAdmin, cat.deleteProduct);
api.get('/products/:id/reviews', cat.getReviews);
api.post('/products/:id/reviews', requireAuth, cat.createReview);

api.get('/categories', cat.getCategories);
api.post('/categories', requireAdmin, cat.createCategory);
api.put('/categories/:id', requireAdmin, cat.updateCategory);
api.delete('/categories/:id', requireAdmin, cat.deleteCategory);
api.post('/newsletter', authLimiter, cat.subscribe);

api.get('/cart', requireAuth, shop.getCart);
api.post('/cart/items', requireAuth, shop.addToCart);
api.put('/cart/items', requireAuth, shop.updateCart);
api.delete('/cart/items', requireAuth, shop.removeFromCart);
api.get('/wishlist', requireAuth, shop.getWishlist);
api.post('/wishlist/:id', requireAuth, shop.addWishlist);
api.delete('/wishlist/:id', requireAuth, shop.removeWishlist);
api.get('/addresses', requireAuth, shop.getAddresses);
api.post('/addresses', requireAuth, shop.addAddress);
api.delete('/addresses/:id', requireAuth, shop.deleteAddress);

api.post('/coupons/validate', shop.getQuote); // validates a coupon and applies the discount
api.post('/orders/quote', shop.getQuote);
api.post('/orders', requireAuth, shop.createOrder);
api.get('/orders', requireAuth, shop.myOrders);
api.get('/orders/:id', requireAuth, shop.getOrder);
api.post('/orders/:id/cancel', requireAuth, shop.cancelMyOrder);

const a = Router();
a.use(requireAdmin);
a.get('/stats', admin.stats);
a.get('/orders', admin.allOrders);
a.patch('/orders/:id', admin.updateOrder);
a.get('/customers', admin.customers);
a.get('/customers/:id/orders', admin.customerOrders);
a.get('/reviews', cat.allReviews);
a.patch('/reviews/:id', cat.moderateReview);
a.delete('/reviews/:id', cat.deleteReview);
a.get('/coupons', admin.coupons);
a.post('/coupons', admin.createCoupon);
a.delete('/coupons/:id', admin.deleteCoupon);
a.post('/upload', upload.single('image'), cat.uploadImage);
api.use('/admin', a);
