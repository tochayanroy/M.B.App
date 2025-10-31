const express = require('express');
const app = express();
const dotenv = require('dotenv');
const passport = require('passport');
const path = require('path');

const db = require('./config/db');
require('./middleware/passport-config')

const userRoutes = require('./routes/userRoutes');
const mimicryRoutes = require('./routes/mimicryRoutes');

dotenv.config();

app.use(express.json());

app.use(passport.initialize());

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/user', userRoutes);
app.use('/mimicry', mimicryRoutes);


app.listen(process.env.PORT, () => {
    console.log(`Server is running on port ${process.env.PORT}`);
});