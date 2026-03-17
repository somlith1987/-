import express from 'express';
import { createServer as createViteServer } from 'vite';
import nodemailer from 'nodemailer';
import twilio from 'twilio';

import fs from 'fs';
import path from 'path';

// ... existing imports ...

const DATA_FILE = path.join(process.cwd(), 'server-data.json');

const INITIAL_USERS = [
  { 
    id: 'U001', 
    username: 'admin', 
    password: '123456', 
    name: 'ຜູ້ດູແລລະບົບ (Super Admin)', 
    role: 'Committee', 
    position: 'IT Support / Admin', 
    avatar: 'https://ui-avatars.com/api/?name=Admin&background=0D8ABC&color=fff', 
    status: 'Active' 
  },
  { 
    id: 'U002', 
    username: 'sonata2bit@gmail.com', 
    password: '123456', 
    name: 'Admin (sonata2bit)', 
    role: 'Committee', 
    position: 'Administrator', 
    avatar: 'https://ui-avatars.com/api/?name=Sonata&background=0D8ABC&color=fff', 
    status: 'Active' 
  }
];

// Helper to read data
const readData = () => {
  let dataObj = { users: [], workers: [], employers: [], logs: [], settings: null };
  
  if (fs.existsSync(DATA_FILE)) {
    try {
      const data = fs.readFileSync(DATA_FILE, 'utf-8');
      dataObj = JSON.parse(data);
    } catch (error) {
      console.error('Error reading data file:', error);
    }
  }

  // Ensure default admins exist
  if (!dataObj.users) dataObj.users = [];
  
  INITIAL_USERS.forEach(defaultAdmin => {
    const adminIndex = (dataObj.users as any[]).findIndex(u => u.username === defaultAdmin.username);
    if (adminIndex === -1) {
      (dataObj.users as any[]).push(defaultAdmin);
    } else {
      // Force update password/status to ensure access
      (dataObj.users as any[])[adminIndex] = {
        ...(dataObj.users as any[])[adminIndex],
        password: defaultAdmin.password,
        status: 'Active',
        role: defaultAdmin.role
      };
    }
  });

  return dataObj;
};

// Helper to write data
const writeData = (data: any) => {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Error writing data file:', error);
  }
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' })); // Increase limit for base64 images

  // --- Data Persistence Routes ---

  // GET all data
  app.get('/api/data', (req, res) => {
    const data = readData();
    res.json(data);
  });

  // POST (Save) all data - simplified for prototype
  // In a real app, we'd have specific endpoints for each entity
  app.post('/api/data', (req, res) => {
    const newData = req.body;
    const currentData = readData();
    
    // Merge logic (simple overwrite for now, or specific field updates)
    // We expect the client to send { workers: [...], ... }
    // If a field is missing in body, keep current
    
    const updatedData = {
      ...currentData,
      ...newData
    };
    
    writeData(updatedData);
    res.json({ success: true });
  });

  // Specific endpoints for granular updates (optional but better)
  app.post('/api/data/workers', (req, res) => {
    const workers = req.body;
    const currentData = readData();
    currentData.workers = workers;
    writeData(currentData);
    res.json({ success: true });
  });
  
  app.post('/api/data/employers', (req, res) => {
    const employers = req.body;
    const currentData = readData();
    currentData.employers = employers;
    writeData(currentData);
    res.json({ success: true });
  });

  app.post('/api/data/logs', (req, res) => {
    const logs = req.body;
    const currentData = readData();
    currentData.logs = logs;
    writeData(currentData);
    res.json({ success: true });
  });

  app.post('/api/data/users', (req, res) => {
    const users = req.body;
    const currentData = readData();
    currentData.users = users;
    writeData(currentData);
    res.json({ success: true });
  });

  app.post('/api/data/settings', (req, res) => {
    const settings = req.body;
    const currentData = readData();
    currentData.settings = settings;
    writeData(currentData);
    res.json({ success: true });
  });

  // --- Notification Routes ---

  // Email Notification
  app.post('/api/notify/email', async (req, res) => {
    console.log('POST /api/notify/email', req.body);
    const { to, subject, text, html } = req.body;

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log('--- SIMULATION MODE: EMAIL ---');
      console.log(`To: ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`Content: ${text}`);
      console.log('------------------------------');
      return res.json({ success: true, simulated: true, message: 'Email sent (Simulated)' });
    }

    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail', // Or use SMTP settings from env
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });

      const info = await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to,
        subject,
        text,
        html,
      });

      console.log('Email sent: %s', info.messageId);
      res.json({ success: true, messageId: info.messageId });
    } catch (error: any) {
      console.error('Error sending email:', error);
      
      // Check for common Gmail authentication error
      if (error.response && error.response.includes('534-5.7.9')) {
        return res.status(401).json({ 
          error: 'Gmail Authentication Failed. You need to use an "App Password" instead of your login password. Go to Google Account > Security > 2-Step Verification > App Passwords.' 
        });
      }
      
      res.status(500).json({ error: error.message || 'Failed to send email' });
    }
  });

  // WhatsApp Notification (via Twilio)
  app.post('/api/notify/whatsapp', async (req, res) => {
    console.log('POST /api/notify/whatsapp', req.body);
    const { to, message } = req.body;

    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_WHATSAPP_NUMBER) {
      console.log('--- SIMULATION MODE: WHATSAPP ---');
      console.log(`To: ${to}`);
      console.log(`Message: ${message}`);
      console.log('---------------------------------');
      return res.json({ success: true, simulated: true, message: 'WhatsApp sent (Simulated)' });
    }

    try {
      const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

      const response = await client.messages.create({
        body: message,
        from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`,
        to: `whatsapp:${to}`,
      });

      console.log('WhatsApp message sent: %s', response.sid);
      res.json({ success: true, sid: response.sid });
    } catch (error) {
      console.error('Error sending WhatsApp message:', error);
      res.status(500).json({ error: 'Failed to send WhatsApp message' });
    }
  });

  // --- Vite Middleware ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production (if needed, though usually handled by nginx/platform)
    app.use(express.static('dist'));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
