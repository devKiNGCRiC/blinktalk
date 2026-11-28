// ============================================
// Authentication Routes
// ============================================

// This file defines all authentication-related routes

// Import Express Router
const express = require('express');
const router = express.Router();

// Import controllers
const {
    register,
    login,
    getCurrentUser,
    logout,
    changePassword,
    verifyTokenRoute,
    forgotPassword,
    resetPassword,
    deleteAccount
} = require('../controllers/authController');

// Import middleware
const { protect } = require('../middleware/auth');
const { authRateLimit } = require('../middleware/rateLimit');
const {
    validateRegistration,
    validateLogin,
    validatePasswordChange,
    validateForgotPassword,
    validateResetPassword
} = require('../middleware/validation');

// ============================================
// Route Definitions
// ============================================

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 * Flow: Request -> Rate limit -> Validation -> Controller
 */
router.post('/register', authRateLimit, validateRegistration, register);

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 * Flow: Request -> Rate limit -> Validation -> Controller
 */
router.post('/login', authRateLimit, validateLogin, login);

/**
 * @route   GET /api/auth/me
 * @desc    Get current logged in user
 * @access  Private
 * Flow: Request -> Auth Middleware -> Controller
 */
router.get('/me', protect, getCurrentUser);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user
 * @access  Private
 * Flow: Request -> Auth Middleware -> Controller
 */
router.post('/logout', protect, logout);

/**
 * @route   POST /api/auth/change-password
 * @desc    Change user password
 * @access  Private
 * Flow: Request -> Auth Middleware -> Validation -> Controller
 */
router.post('/change-password', protect, validatePasswordChange, changePassword);

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Email a 6-digit password reset code
 * @access  Public
 */
router.post('/forgot-password', authRateLimit, validateForgotPassword, forgotPassword);

/**
 * @route   POST /api/auth/reset-password
 * @desc    Set a new password with the emailed code, then log in
 * @access  Public
 */
router.post('/reset-password', authRateLimit, validateResetPassword, resetPassword);

/**
 * @route   DELETE /api/auth/account
 * @desc    Permanently delete the account (needs the password)
 * @access  Private
 */
router.delete('/account', protect, deleteAccount);

/**
 * @route   GET /api/auth/verify
 * @desc    Verify if token is valid
 * @access  Private
 * Flow: Request -> Auth Middleware -> Controller
 */
router.get('/verify', protect, verifyTokenRoute);

// ============================================
// Export Router
// ============================================

module.exports = router;
