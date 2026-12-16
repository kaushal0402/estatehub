const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const connectDB = require('./config/db');
const { getJwtSecret } = require('./config/jwt');

// Load environment variables
dotenv.config();

const app = express();

// Middleware
const configuredFrontendUrls = (process.env.FRONTEND_URL || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((url) => url.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || configuredFrontendUrls.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origin is not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));
app.use(mongoSanitize({
  replaceWith: '_',
  allowDots: false
}));

// Models for seed check
const User = require('./models/User');
const Property = require('./models/Property');

// Seed demo users and listings only when explicitly enabled outside production.
const seedInitialData = async () => {
  const enabled = String(process.env.SEED_DEMO_DATA || '').trim().toLowerCase() === 'true';
  if (!enabled) {
    console.log('Demo data seeding is disabled (set SEED_DEMO_DATA=true to enable).');
    return;
  }
  if ((process.env.NODE_ENV || '').toLowerCase() === 'production') {
    console.warn('Demo data seeding is disabled in production.');
    return;
  }

  const findOrCreateDemoUser = async ({ name, email, phone, password }) => {
    const normalizedEmail = email.toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) return existingUser;

    const hashedPassword = await bcrypt.hash(password, 10);
    try {
      return await User.create({
        name,
        email: normalizedEmail,
        phone,
        password: hashedPassword
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      return User.findOne({ email: normalizedEmail });
    }
  };

  const demoUser1 = await findOrCreateDemoUser({
    name: 'EstateHub Demo User 1',
    email: 'demo1@property.com',
    phone: '9123456780',
    password: 'demo123'
  });
  await findOrCreateDemoUser({
    name: 'EstateHub Demo User 2',
    email: 'demo2@property.com',
    phone: '9871234560',
    password: 'demo456'
  });

  const sampleProperties = [
    {
      title: 'Luxury 3BHK Villa with Private Garden',
      propertyType: 'Villa',
      location: 'Palm Avenue, Green Hills',
      city: 'Mumbai',
      price: 18500000,
      bedrooms: 3,
      bathrooms: 3,
      area: 2800,
      description: 'Spacious modern luxury villa featuring landscaped private garden, Italian marble flooring, and 24/7 security.',
      image: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=800&q=80',
      purpose: 'Sale',
      status: 'Approved',
      isAvailable: true
    },
    {
      title: 'Modern High-Rise Apartment with Skyline View',
      propertyType: 'Apartment',
      location: 'Sunset Boulevard, Marine Drive',
      city: 'Mumbai',
      price: 75000,
      bedrooms: 2,
      bathrooms: 2,
      area: 1250,
      description: 'Fully furnished 2 BHK apartment on the 18th floor with sea-facing balcony, clubhouse, gym, and swimming pool.',
      image: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80',
      purpose: 'Rent',
      status: 'Approved',
      isAvailable: true
    },
    {
      title: 'Contemporary Independent House',
      propertyType: 'House',
      location: 'Sector 42, Golf Course Road',
      city: 'Gurugram',
      price: 24000000,
      bedrooms: 4,
      bathrooms: 4,
      area: 3200,
      description: 'Architect-designed independent house with modular kitchen, private terrace, solar power setup, and double garage.',
      image: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80',
      purpose: 'Sale',
      status: 'Approved',
      isAvailable: true
    },
    {
      title: 'Cozy 2BHK City Flat near Tech Park',
      propertyType: 'Flat',
      location: 'Indiranagar 100ft Road',
      city: 'Bangalore',
      price: 38000,
      bedrooms: 2,
      bathrooms: 2,
      area: 1100,
      description: 'Well-ventilated flat close to metro station and tech parks. Power backup, lift, and covered parking included.',
      image: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80',
      purpose: 'Rent',
      status: 'Approved',
      isAvailable: true
    },
    {
      title: 'Premium Penthouse with Rooftop Deck',
      propertyType: 'Apartment',
      location: 'Banjara Hills Road No. 12',
      city: 'Hyderabad',
      price: 32000000,
      bedrooms: 4,
      bathrooms: 5,
      area: 4100,
      description: 'Exclusive top-floor penthouse with private infinity plunge pool, automated home controls, and panoramic city views.',
      image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80',
      purpose: 'Sale',
      status: 'Approved',
      isAvailable: true
    }
  ];

  let insertedProperties = 0;
  for (const property of sampleProperties) {
    const existingProperty = await Property.findOne({
      owner: demoUser1._id,
      title: property.title,
      location: property.location,
      city: property.city
    });
    if (!existingProperty) {
      await Property.create({ ...property, owner: demoUser1._id });
      insertedProperties += 1;
    }
  }
  console.log(`Demo data ready; inserted ${insertedProperties} sample properties.`);
};

// Mount Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/properties', require('./routes/properties'));
app.use('/api/inquiries', require('./routes/inquiries'));
app.use('/api/favorites', require('./routes/favorites'));
// Root endpoint
app.get('/', (req, res) => {
  res.send('Online Property Listing and Management System API is running...');
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  const status = err.status || (err.message === 'Origin is not allowed by CORS' ? 403 : 500);
  const message = process.env.NODE_ENV === 'production'
    ? 'An unexpected server error occurred'
    : (err.message || 'An unexpected server error occurred');
  res.status(status).json({ message });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  getJwtSecret();
  await connectDB();
  await seedInitialData();
  const migration = await Property.updateMany(
    { purpose: 'Buy/Sale' },
    { $set: { purpose: 'Sale' } }
  );
  if (migration.modifiedCount > 0) {
    console.log(`Migrated ${migration.modifiedCount} Buy/Sale properties to Sale`);
  }

  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error('Server startup failed:', error.message || error);
  process.exit(1);
});
