// ============================================
// Authentication Controller
// ============================================

// This file handles all authentication-related logic

const crypto = require('crypto');

// Import models
const User = require('../models/User');
const Message = require('../models/Message');

// Email (SMTP, or the console in development)
const { sendMail } = require('../config/mailer');

// Import JWT utility
const { generateToken } = require('../config/jwt');

// ============================================
// Register New User
// ============================================

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
const register = async (req, res) => {
    try {
        // Step 1: Extract data from request body
        const { username, email, password, displayName } = req.body;

        // Step 2: Check if user already exists with same email
        const existingUserByEmail = await User.findOne({ email: email.toLowerCase() });
        if (existingUserByEmail) {
            return res.status(400).json({
                success: false,
                message: 'Email is already registered'
            });
        }

        // Step 3: Check if username is already taken
        const existingUserByUsername = await User.findOne({ username });
        if (existingUserByUsername) {
            return res.status(400).json({
                success: false,
                message: 'Username is already taken'
            });
        }

        // Step 4: Create new user
        // Password will be automatically hashed by the pre-save middleware in User model
        const user = await User.create({
            username,
            email: email.toLowerCase(),
            password,
            displayName: displayName || username, // Use username if displayName not provided
            avatar: `https://ui-avatars.com/api/?background=random&name=${username}`, // Generate avatar
            acceptedTermsAt: new Date() // Validation already checked acceptedTerms
        });

        // Step 5: Generate JWT token for the user
        const token = generateToken(user._id);

        // Step 6: Get user object without sensitive information
        const safeUser = user.toSafeObject();

        // Step 7: Send success response
        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            data: {
                user: safeUser,
                token
            }
        });

    } catch (error) {
        // Handle errors
        console.error('Register Error:', error);
        res.status(500).json({
            success: false,
            message: 'Error registering user',
            error: error.message
        });
    }
};

// ============================================
// Login User
// ============================================

/**
 * @route   POST /api/auth/login
 * @desc    Login user and return JWT token
 * @access  Public
 */
const login = async (req, res) => {
    try {
        // Step 1: Extract credentials from request body
        const { identifier, password } = req.body;
        // identifier can be either email or username

        // Step 2: Find user by email or username
        const user = await User.findByIdentifier(identifier);

        // Check if user exists
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Step 3: Check if account is active
        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Your account has been deactivated. Please contact support.'
            });
        }

        // Step 4: Verify password
        const isPasswordCorrect = await user.comparePassword(password);
        
        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Step 5: Generate JWT token
        const token = generateToken(user._id);

        // Step 6: Update user's last seen
        user.lastSeen = new Date();
        await user.save();

        // Step 7: Get user object without sensitive information
        const safeUser = user.toSafeObject();

        // Step 8: Send success response
        res.status(200).json({
            success: true,
            message: 'Login successful',
            data: {
                user: safeUser,
                token
            }
        });

    } catch (error) {
        // Handle errors
        console.error('Login Error:', error);
        res.status(500).json({
            success: false,
            message: 'Error logging in',
            error: error.message
        });
    }
};

// ============================================
// Get Current User
// ============================================

/**
 * @route   GET /api/auth/me
 * @desc    Get current logged in user
 * @access  Private
 */
const getCurrentUser = async (req, res) => {
    try {
        // req.user is set by protect middleware
        // It already contains user data without password
        
        // Get fresh user data from database
        const user = await User.findById(req.user._id).select('-password');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Send user data
        res.status(200).json({
            success: true,
            data: {
                user: user.toSafeObject()
            }
        });

    } catch (error) {
        // Handle errors
        console.error('Get Current User Error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching user data',
            error: error.message
        });
    }
};

// ============================================
// Logout User
// ============================================

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user (mainly for updating status)
 * @access  Private
 */
const logout = async (req, res) => {
    try {
        // Update user's online status to false
        await User.findByIdAndUpdate(req.user._id, {
            isOnline: false,
            lastSeen: new Date(),
            socketId: null
        });

        // Send success response
        res.status(200).json({
            success: true,
            message: 'Logged out successfully'
        });

    } catch (error) {
        // Handle errors
        console.error('Logout Error:', error);
        res.status(500).json({
            success: false,
            message: 'Error logging out',
            error: error.message
        });
    }
};

// ============================================
// Change Password
// ============================================

/**
 * @route   POST /api/auth/change-password
 * @desc    Change user password
 * @access  Private
 */
const changePassword = async (req, res) => {
    try {
        // Step 1: Extract passwords from request
        const { currentPassword, newPassword } = req.body;

        // Step 2: Get user with password field
        const user = await User.findById(req.user._id).select('+password');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Step 3: Verify current password
        const isPasswordCorrect = await user.comparePassword(currentPassword);
        
        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        // Step 4: Update password
        // Password will be automatically hashed by pre-save middleware
        user.password = newPassword;
        await user.save();

        // Step 5: Send success response
        res.status(200).json({
            success: true,
            message: 'Password changed successfully'
        });

    } catch (error) {
        // Handle errors
        console.error('Change Password Error:', error);
        res.status(500).json({
            success: false,
            message: 'Error changing password',
            error: error.message
        });
    }
};

// ============================================
// Verify Token
// ============================================

/**
 * @route   GET /api/auth/verify
 * @desc    Verify if token is valid
 * @access  Public
 */
const verifyTokenRoute = async (req, res) => {
    try {
        // If we reach here, token is valid (protect middleware verified it)
        res.status(200).json({
            success: true,
            message: 'Token is valid',
            data: {
                user: req.user.toSafeObject()
            }
        });

    } catch (error) {
        // Handle errors
        console.error('Verify Token Error:', error);
        res.status(500).json({
            success: false,
            message: 'Error verifying token',
            error: error.message
        });
    }
};

// ============================================
// Forgot / Reset Password
// ============================================

const RESET_CODE_TTL_MS = 15 * 60 * 1000;
const RESET_MAX_ATTEMPTS = 5;

const hashCode = code => crypto.createHash('sha256').update(code).digest('hex');

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Email a 6-digit reset code. Always answers the same way, so it
 *          can't be used to find out which emails have accounts.
 * @access  Public
 */
const forgotPassword = async (req, res) => {
    try {
        const email = req.body.email.trim().toLowerCase();
        const user = await User.findOne({ email, isActive: true });

        if (user) {
            const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
            user.resetCodeHash = hashCode(code);
            user.resetCodeExpires = new Date(Date.now() + RESET_CODE_TTL_MS);
            user.resetAttempts = 0;
            await user.save();

            await sendMail({
                to: user.email,
                subject: 'Your BlinkTalk reset code',
                text: `Your code is ${code}\n\nIt expires in 15 minutes. If you didn't ask to reset your password, you can ignore this email.`
            });
        }

        res.status(200).json({
            success: true,
            message: 'If an account uses that email, we sent it a code.'
        });
    } catch (error) {
        console.error('Forgot Password Error:', error);
        res.status(500).json({ success: false, message: 'Couldn\'t send the code. Try again.' });
    }
};

/**
 * @route   POST /api/auth/reset-password
 * @desc    Check the code, set the new password and log the user in
 * @access  Public
 */
const resetPassword = async (req, res) => {
    const invalid = () => res.status(400).json({
        success: false,
        message: 'That code is wrong or has expired. Ask for a new one.'
    });

    try {
        const email = req.body.email.trim().toLowerCase();
        const user = await User.findOne({ email, isActive: true })
            .select('+resetCodeHash +resetCodeExpires +resetAttempts');

        if (!user || !user.resetCodeHash || user.resetCodeExpires < new Date()
            || user.resetAttempts >= RESET_MAX_ATTEMPTS) {
            return invalid();
        }

        if (hashCode(req.body.code.trim()) !== user.resetCodeHash) {
            user.resetAttempts += 1;
            await user.save();
            return invalid();
        }

        user.password = req.body.password;
        user.resetCodeHash = null;
        user.resetCodeExpires = null;
        user.resetAttempts = 0;
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password updated',
            data: { user: user.toSafeObject(), token: generateToken(user._id) }
        });
    } catch (error) {
        console.error('Reset Password Error:', error);
        res.status(500).json({ success: false, message: 'Couldn\'t reset your password. Try again.' });
    }
};

// ============================================
// Delete Account
// ============================================

/**
 * @route   DELETE /api/auth/account
 * @desc    Permanently delete the account, its friendships and private messages
 * @access  Private
 */
const deleteAccount = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('+password');
        if (!user || !(await user.comparePassword(req.body?.password || ''))) {
            return res.status(401).json({ success: false, message: 'Password is incorrect' });
        }

        const me = user._id;
        const friends = user.friends.map(id => id.toString());

        await User.updateMany({}, { $pull: { friends: me, blockedUsers: me } });
        await Message.deleteMany({ room: null, $or: [{ sender: me }, { receiver: me }] });
        await User.deleteOne({ _id: me });

        // Friends' apps drop the chat right away
        const io = req.app.get('io');
        if (io) {
            friends.forEach(id => io.to(`user:${id}`).emit('friend:removed', { userId: me.toString() }));
        }

        res.status(200).json({ success: true, message: 'Account deleted' });
    } catch (error) {
        console.error('Delete Account Error:', error);
        res.status(500).json({ success: false, message: 'Couldn\'t delete your account. Try again.' });
    }
};

// ============================================
// Export Controller Functions
// ============================================

module.exports = {
    register,
    login,
    getCurrentUser,
    logout,
    changePassword,
    verifyTokenRoute,
    forgotPassword,
    resetPassword,
    deleteAccount
};
