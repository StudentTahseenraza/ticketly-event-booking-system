process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://localhost:27017/ticketing_test';
process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1h';
process.env.BCRYPT_ROUNDS = '4'; // fast hashing in tests
process.env.CORS_ORIGIN = 'http://localhost:5173,https://app.example.com';
