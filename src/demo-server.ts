import express, { Request, Response } from 'express';
import bodyParser from 'body-parser';

const app = express();
const PORT = 3000;

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// =======================
// UI PAGES
// =======================

const commonCss = `
  <style>
    body { font-family: 'Inter', sans-serif; background-color: #f3f4f6; color: #1f2937; margin: 0; padding: 0; display: flex; justify-content: center; align-items: center; height: 100vh; }
    .card { background: white; padding: 30px; border-radius: 8px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); width: 100%; max-width: 400px; text-align: center; }
    input { width: 90%; padding: 10px; margin: 10px 0; border: 1px solid #d1d5db; border-radius: 4px; }
    button { background-color: #3b82f6; color: white; border: none; padding: 10px 20px; border-radius: 4px; cursor: pointer; font-weight: bold; width: 95%; }
    button:hover { background-color: #2563eb; }
  </style>
`;

app.get('/login', (req: Request, res: Response) => {
  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Demo Login</title>
        ${commonCss}
      </head>
      <body>
        <div class="card">
          <h2>Welcome Back</h2>
          <p>Sign in to your account</p>
          <form method="POST" action="/api/v1/auth">
            <input type="text" name="username" placeholder="Username" required />
            <input type="password" name="password" placeholder="Password" required />
            <button type="submit">Login</button>
          </form>
        </div>
      </body>
    </html>
  `);
});

app.get('/dashboard', (req: Request, res: Response) => {
  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Dashboard</title>
        ${commonCss}
      </head>
      <body>
        <div class="card">
          <h2>Dashboard</h2>
          <p>You have successfully authenticated!</p>
          <button onclick="window.location.href='/profile'">Go to Profile</button>
          <button onclick="window.location.href='/login'" style="background-color: #ef4444; margin-top:10px;">Logout</button>
        </div>
      </body>
    </html>
  `);
});

app.get('/profile', (req: Request, res: Response) => {
  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>User Profile</title>
        ${commonCss}
      </head>
      <body>
        <div class="card">
          <h2>User Profile</h2>
          <p>Name: Test User</p>
          <p>Email: test@example.com</p>
          <button onclick="window.location.href='/settings'">Account Settings</button>
          <button onclick="window.location.href='/dashboard'" style="background-color: #6b7280; margin-top:10px;">Back to Dashboard</button>
        </div>
      </body>
    </html>
  `);
});

app.get('/settings', (req: Request, res: Response) => {
  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Settings</title>
        ${commonCss}
      </head>
      <body>
        <div class="card">
          <h2>Settings</h2>
          <form method="POST" action="/api/v1/settings">
            <input type="text" name="theme" placeholder="Light / Dark" required />
            <button type="submit">Save Settings</button>
          </form>
          <button onclick="window.location.href='/profile'" style="background-color: #6b7280; margin-top:10px;">Back to Profile</button>
        </div>
      </body>
    </html>
  `);
});

app.get('/cart', (req: Request, res: Response) => {
  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Shopping Cart</title>
        ${commonCss}
      </head>
      <body>
        <div class="card">
          <h2>Your Cart</h2>
          <p>1x Super Awesome Item - $99.00</p>
          <form method="POST" action="/api/v1/cart/add">
            <input type="text" name="coupon" placeholder="Discount Code" />
            <button type="submit">Apply Code</button>
          </form>
          <button onclick="window.location.href='/api/v1/checkout'" style="background-color: #10b981; margin-top:10px;">Checkout Now</button>
        </div>
      </body>
    </html>
  `);
});


// =======================
// API ENDPOINTS
// =======================

app.post('/api/v1/auth', (req: Request, res: Response) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }
  
  // Vulnerability mockup: SQL Injection sensitivity simulator
  if (username.includes('DROP TABLE') || username.includes('OR 1=1')) {
    // Simulated backend crash
    return res.status(500).json({ error: 'FATAL: Database constraint violation.' });
  }

  // Simulate authentication Success
  res.status(200).json({ token: 'mock-jwt-token-12345', status: 'authenticated' });
});

app.post('/api/v1/checkout', (req: Request, res: Response) => {
  const payload = req.body;
  
  if (!payload || Object.keys(payload).length === 0) {
    return res.status(400).json({ error: 'Payload missing' });
  }

  // Detect fuzzing data
  if (JSON.stringify(payload).includes('<script>') || JSON.stringify(payload).includes('DROP TABLE')) {
    return res.status(403).json({ error: 'WAF Block: Malformed execution sequence detected in payload.' });
  }

  // Simulate successful checkout
  res.status(200).json({ orderId: 'ORD-9999', status: 'success' });
});

app.get('/api/v1/user', (req: Request, res: Response) => {
  res.status(200).json({ id: 1, name: 'Test User', roles: ['admin', 'user'] });
});

app.post('/api/v1/settings', (req: Request, res: Response) => {
  const { theme } = req.body;
  if (!theme) return res.status(400).json({ error: 'Theme setting is required.' });
  
  // Adversarial trap: Unhandled null reference
  if (theme.includes('undefined')) {
    return res.status(500).json({ error: 'FATAL: Properties of undefined reading theme mapping.' });
  }
  res.status(200).json({ status: 'Settings updated', theme });
});

app.post('/api/v1/cart/add', (req: Request, res: Response) => {
  const payload = req.body;
  // Race condition/lag demo vulnerability
  if (JSON.stringify(payload).includes('delay=true')) {
     setTimeout(() => {
        res.status(200).json({ status: 'Item added successfully despite lag.' });
     }, 4000);
     return;
  }
  res.status(200).json({ status: 'Item added successfully.' });
});

// Start the server
app.listen(PORT, () => {
  console.log(`✅ Demo Website & API running locally at http://localhost:${PORT} `);
  console.log(`   UI Login:     http://localhost:${PORT}/login`);
  console.log(`   UI Dashboard: http://localhost:${PORT}/dashboard`);
  console.log(`   UI Profile:   http://localhost:${PORT}/profile`);
  console.log(`   UI Settings:  http://localhost:${PORT}/settings`);
  console.log(`   UI Cart:      http://localhost:${PORT}/cart`);
  console.log(`\n   API Auth:       http://localhost:${PORT}/api/v1/auth`);
  console.log(`   API Checkout:   http://localhost:${PORT}/api/v1/checkout`);
  console.log(`   API User Get:   http://localhost:${PORT}/api/v1/user`);
  console.log(`   API Settings:   http://localhost:${PORT}/api/v1/settings`);
  console.log(`   API Cart Add:   http://localhost:${PORT}/api/v1/cart/add`);
});
