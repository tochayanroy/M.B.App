const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/userSchema');
const passport = require('passport');
const generateTokens = require('../utils/generateToken');



// Admin middleware
const adminMiddleware = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ message: 'Access denied. Admin privileges required.' });
    }
};

router.post('/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Validate required fields
        if (!username || !email || !password) {
            return res.status(400).json({
                message: 'Please provide all required fields: username, email, password'
            });
        }

        // Check if user already exists
        const existingUser = await User.findOne({
            $or: [{ email }, { username }]
        });

        if (existingUser) {
            return res.status(400).json({
                message: 'User already exists with this email or username'
            });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create new user
        const newUser = new User({
            username,
            email,
            password: hashedPassword,
            isApproved: false
        });

        await newUser.save();

        const { auth_token } = await generateTokens(newUser);

        res.status(201).json({
            message: 'User registered successfully. Waiting for admin approval.',
            auth_token,
            user: {
                id: newUser._id,
                username: newUser.username,
                email: newUser.email,
                role: newUser.role,
                profilePicture: newUser.profilePicture,
                isApproved: newUser.isApproved
            }
        });

    } catch (error) {
        console.error('Registration error:', error);
        
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: 'Invalid input data' });
        }
        
        res.status(500).json({ message: 'Server error during registration' });
    }
});


router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate required fields
        if (!email || !password) {
            return res.status(400).json({ 
                message: 'Please provide both email and password' 
            });
        }

        // Check if user exists
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        // Check if user is approved
        if (!user.isApproved) {
            return res.status(403).json({
                message: 'Your account is pending approval. Please contact administrator.'
            });
        }

        // Validate password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        const { auth_token } = await generateTokens(user);

        res.json({
            message: 'Login successful',
            auth_token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
                profilePicture: user.profilePicture,
                isApproved: user.isApproved
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error during login' });
    }
});


router.get('/profile', passport.authenticate('jwt', { session: false }), async (req, res) => {
    try {
        if (!req.user) {
            return res.status(404).json({ status: false, error: 'User not found' });
        }
        
        const profile = {
            id: req.user._id,
            username: req.user.username,
            email: req.user.email,
            role: req.user.role,
            profilePicture: req.user.profilePicture,
            isApproved: req.user.isApproved
        };

        res.status(200).json({ status: true, profile });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ status: false, error: 'Internal Server Error' });
    }
});


router.put('/profile', passport.authenticate('jwt', { session: false }), async (req, res) => {
    try {
        const { username, profilePicture } = req.body;

        const updateFields = {};
        if (username) updateFields.username = username;
        if (profilePicture) updateFields.profilePicture = profilePicture;

        // Check if username already exists (excluding current user)
        if (username) {
            const existingUser = await User.findOne({ 
                username, 
                _id: { $ne: req.user._id } 
            });
            if (existingUser) {
                return res.status(400).json({ message: 'Username already exists' });
            }
        }

        const updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            { $set: updateFields },
            { new: true, runValidators: true }
        ).select('-password');

        if (!updatedUser) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json({
            message: 'Profile updated successfully',
            user: updatedUser
        });

    } catch (error) {
        console.error('Profile update error:', error);

        if (error.code === 11000) {
            return res.status(400).json({ message: 'Username already exists' });
        }

        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: 'Invalid input data' });
        }

        res.status(500).json({ message: 'Server error during profile update' });
    }
});


router.get('/pending', passport.authenticate('jwt', { session: false }), adminMiddleware, async (req, res) => {
    try {
        const pendingUsers = await User.find({ isApproved: false })
            .select('-password')
            .sort({ createdAt: -1 });

        res.json({
            message: 'Pending users retrieved successfully',
            count: pendingUsers.length,
            users: pendingUsers
        });
    } catch (error) {
        console.error('Pending users fetch error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});


router.put('/approve/:userId', passport.authenticate('jwt', { session: false }), adminMiddleware, async (req, res) => {
    try {
        const { userId } = req.params;
        const { action } = req.body; // 'approve' or 'reject'

        if (!['approve', 'reject'].includes(action)) {
            return res.status(400).json({ message: 'Invalid action. Use "approve" or "reject"' });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        user.isApproved = action === 'approve';
        await user.save();

        res.json({
            message: `User ${action === 'approve' ? 'approved' : 'rejected'} successfully`,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                isApproved: user.isApproved
            }
        });

    } catch (error) {
        console.error('User approval error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});


router.get('/', passport.authenticate('jwt', { session: false }), adminMiddleware, async (req, res) => {
    try {
        const users = await User.find()
            .select('-password')
            .sort({ createdAt: -1 });

        res.json({
            message: 'Users retrieved successfully',
            count: users.length,
            users: users
        });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});


router.get('/:userId', passport.authenticate('jwt', { session: false }), adminMiddleware, async (req, res) => {
    try {
        const { userId } = req.params;

        const user = await User.findById(userId).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json({
            message: 'User retrieved successfully',
            user: user
        });
    } catch (error) {
        console.error('Get user error:', error);
        
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid user ID' });
        }
        
        res.status(500).json({ message: 'Server error' });
    }
});


router.delete('/:userId', passport.authenticate('jwt', { session: false }), adminMiddleware, async (req, res) => {
    try {
        const { userId } = req.params;

        // Prevent admin from deleting themselves
        if (userId === req.user._id.toString()) {
            return res.status(400).json({ message: 'Cannot delete your own account' });
        }

        const user = await User.findByIdAndDelete(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json({ 
            message: 'User deleted successfully',
            deletedUser: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {
        console.error('User deletion error:', error);
        
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid user ID' });
        }
        
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;