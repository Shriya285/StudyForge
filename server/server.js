const express = require('express');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('./config/db');
const aiRoutes = require('./routes/aiRoutes');
const userRoutes = require('./routes/userRoutes');
const authRoutes = require('./routes/authRoutes');    // ← add this

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api', aiRoutes);
app.use('/api', userRoutes);
app.use('/api/auth', authRoutes);                    // ← add this

// Basic test route
app.get('/api/test', (req, res) => {
  res.json({ message: 'Backend working' });
});

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});