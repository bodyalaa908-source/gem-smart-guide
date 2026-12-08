// Loaded before every test file. Tests never touch real cloud storage or the recognition API.
import 'dotenv/config';
process.env.NODE_ENV = 'test';
process.env.STORAGE_DRIVER = 'memory';
process.env.BCRYPT_ROUNDS = '4';
process.env.GEMINI_API_KEY = '';
process.env.ANTHROPIC_API_KEY = ''; // forces "recognition unavailable" so nothing is faked
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.CLIENT_ORIGIN ||= 'http://localhost:5173';
process.env.SUPABASE_URL ||= 'https://example.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY ||= 'test-key';
process.env.JWT_SECRET ||= 'test-secret-test-secret-test-secret-123';
