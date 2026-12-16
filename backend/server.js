const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const mongoose = require('mongoose');
const { isProduction, frontendOrigins } = require('./config/environment');
const connectDB = require('./config/db');
const { getJwtSecret } = require('./config/jwt');

if (!isProduction()) dotenv.config({ path: require('node:path').join(__dirname, '.env') });

const app = express();
const production = isProduction();
if (process.env.RENDER === 'true') app.set('trust proxy', 1);

// Middleware
const configuredFrontendUrls = frontendOrigins();

app.use(cors({
  origin(origin, callback) {
    if (!origin || configuredFrontendUrls.has(origin)) {
      return callback(null, true);
    }
    return callback(Object.assign(new Error('Origin is not allowed by CORS'), { status: 403 }));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));
app.get('/health', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    if (mongoose.connection.readyState !== 1) return res.status(503).json({ ok: false });
    await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 2000 });
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false });
  }
});
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use(express.json({ limit: '10mb' }));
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
  if (production || !enabled) return;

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
  const status = err.status || 500;
  if (status === 403) return res.status(403).json({ message: 'Origin is not allowed by CORS' });
  if (status === 413) return res.status(413).json({ message: 'Request exceeds the 10 MB limit' });
  if (status === 400) return res.status(400).json({ message: 'Invalid request body' });
  console.error('Request failed', err.name);
  res.status(status).json({ message: 'An unexpected server error occurred' });
});

const startServer = async (port = Number(process.env.PORT || 5000), host = '0.0.0.0') => {
  getJwtSecret();
  await connectDB();
  if (!production) await seedInitialData();
  const migration = await Property.updateMany(
    { purpose: 'Buy/Sale' },
    { $set: { purpose: 'Sale' } }
  );
  if (migration.modifiedCount > 0) {
    console.log(`Migrated ${migration.modifiedCount} Buy/Sale properties to Sale`);
  }

  return new Promise((resolve, reject) => {
    const server = app.listen(port, host, () => {
      console.log(`Server running on port ${server.address().port}`);
      resolve(server);
    });
    server.once('error', reject);
  });
};

if (require.main === module) {
  startServer().then((server) => {
    const shutdown = () => {
      server.close(async () => {
        await mongoose.disconnect();
      });
    };
    process.once('SIGTERM', shutdown);
    process.once('SIGINT', shutdown);
  }).catch((error) => {
    const safeMessage = /^(JWT_SECRET |A valid MONGO_URI |MongoDB connection failed\.)/.test(error.message)
      ? error.message : 'Check the deployment settings and database permissions.';
    console.error('Server startup failed.', safeMessage);
    process.exit(1);
  });
}

module.exports = { app, startServer };
