import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import session from "express-session";
import multer from "multer";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Database
const db = new Database("reclaim.db");
db.pragma("journal_mode = WAL");

// Create Tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student',
    points INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    item_name TEXT NOT NULL,
    category TEXT NOT NULL,
    sub_category TEXT,
    location TEXT NOT NULL,
    lat REAL,
    lng REAL,
    date TEXT NOT NULL,
    photo TEXT,
    type TEXT NOT NULL, -- 'lost' or 'found'
    status TEXT NOT NULL DEFAULT 'active', -- 'active' or 'found'
    verification_status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'verified', 'rejected', 'flagged'
    match_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  );

  CREATE TABLE IF NOT EXISTS password_resets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL,
    token TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    item_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    is_read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users (id),
    FOREIGN KEY (receiver_id) REFERENCES users (id),
    FOREIGN KEY (item_id) REFERENCES items (id)
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    message TEXT NOT NULL,
    is_read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  );
`);

// Add missing columns if they don't exist (for existing databases)
try { db.exec("ALTER TABLE items ADD COLUMN sub_category TEXT;"); } catch (e) {}
try { db.exec("ALTER TABLE items ADD COLUMN verification_status TEXT NOT NULL DEFAULT 'pending';"); } catch (e) {}
try { db.exec("ALTER TABLE items ADD COLUMN lat REAL;"); } catch (e) {}
try { db.exec("ALTER TABLE items ADD COLUMN lng REAL;"); } catch (e) {}
try { db.exec("ALTER TABLE items ADD COLUMN description TEXT;"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN points INTEGER DEFAULT 0;"); } catch (e) {}

// Seed Admin
const adminEmail = process.env.ADMIN_EMAIL || "avniet.admin@gmail.com";
const adminPassword = process.env.ADMIN_PASSWORD || "avnietadmin";
const adminExists = db.prepare("SELECT * FROM users WHERE email = ?").get(adminEmail);
if (!adminExists) {
  const hashedPassword = bcrypt.hashSync(adminPassword, 10);
  db.prepare("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)").run(
    "Admin",
    adminEmail,
    hashedPassword,
    "admin"
  );
}

// Seed Initial Items (5 Lost, 5 Found)
const itemsCount = db.prepare("SELECT COUNT(*) as count FROM items").get() as any;
if (itemsCount.count === 0) {
  const adminId = (db.prepare("SELECT id FROM users WHERE email = ?").get(adminEmail) as any).id;
  
  const seedItems = [
    { name: "Lost book near canteen", cat: "Things", sub: "Books", loc: "Canteen", type: "lost", photo: "https://picsum.photos/seed/collegebook/800/600", lat: 17.2086, lng: 78.5865 },
    { name: "Blue Water Bottle", cat: "Things", sub: "Bottles", loc: "Ground", type: "lost", photo: "https://picsum.photos/seed/waterbottle/800/600", lat: 17.2082, lng: 78.5860 },
    { name: "iPhone 13", cat: "Electronics", sub: "Phones", loc: "Library", type: "lost", photo: "https://picsum.photos/seed/iphone/800/600", lat: 17.2085, lng: 78.5870 },
    { name: "Keys near gate", cat: "Things", sub: "Keys", loc: "Main Gate", type: "lost", photo: "https://picsum.photos/seed/keys/800/600", lat: 17.2095, lng: 78.5875 },
    { name: "Wallet in library", cat: "Money", sub: "Wallets", loc: "Library", type: "lost", photo: "https://picsum.photos/seed/wallet/800/600", lat: 17.2084, lng: 78.5872 },
    { name: "One bottle", cat: "Things", sub: "Bottles", loc: "Classroom 101", type: "found", photo: "https://picsum.photos/seed/foundbottle/800/600", lat: 17.2088, lng: 78.5878 },
    { name: "Calculator", cat: "Electronics", sub: "Calculators", loc: "Lab", type: "found", photo: "https://picsum.photos/seed/scientific-calculator/800/600", lat: 17.2083, lng: 78.5882 },
    { name: "Glasses", cat: "Things", sub: "Eyewear", loc: "Auditorium", type: "found", photo: "https://picsum.photos/seed/glasses/800/600", lat: 17.2081, lng: 78.5875 },
    { name: "Umbrella", cat: "Things", sub: "Accessories", loc: "Parking", type: "found", photo: "https://picsum.photos/seed/umbrella/800/600", lat: 17.2092, lng: 78.5885 },
    { name: "Watch", cat: "Electronics", sub: "Watches", loc: "Gym", type: "found", photo: "https://picsum.photos/seed/wristwatch/800/600", lat: 17.2080, lng: 78.5868 }
  ];

  const insertItem = db.prepare(`
    INSERT INTO items (user_id, item_name, category, sub_category, location, date, type, photo, lat, lng, verification_status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'verified')
  `);

  seedItems.forEach(item => {
    insertItem.run(adminId, item.name, item.cat, item.sub, item.loc, new Date().toISOString().split('T')[0], item.type, item.photo, item.lat, item.lng);
  });
}

// Update existing seeded items with real coordinates and better placeholders
db.prepare("UPDATE items SET lat = 17.2086, lng = 78.5865, photo = 'https://picsum.photos/seed/collegebook/800/600' WHERE item_name = 'Lost book near canteen'").run();
db.prepare("UPDATE items SET lat = 17.2082, lng = 78.5860, photo = 'https://picsum.photos/seed/waterbottle/800/600' WHERE item_name = 'Blue Water Bottle'").run();
db.prepare("UPDATE items SET lat = 17.2085, lng = 78.5870, photo = 'https://picsum.photos/seed/iphone/800/600' WHERE item_name = 'iPhone 13'").run();
db.prepare("UPDATE items SET lat = 17.2095, lng = 78.5875, photo = 'https://picsum.photos/seed/keys/800/600' WHERE item_name = 'Keys near gate'").run();
db.prepare("UPDATE items SET lat = 17.2084, lng = 78.5872, photo = 'https://picsum.photos/seed/wallet/800/600' WHERE item_name = 'Wallet in library'").run();
db.prepare("UPDATE items SET lat = 17.2088, lng = 78.5878, photo = 'https://picsum.photos/seed/foundbottle/800/600' WHERE item_name = 'One bottle'").run();
db.prepare("UPDATE items SET lat = 17.2083, lng = 78.5882, photo = 'https://picsum.photos/seed/scientific-calculator/800/600' WHERE item_name = 'Calculator'").run();
db.prepare("UPDATE items SET lat = 17.2081, lng = 78.5875, photo = 'https://picsum.photos/seed/glasses/800/600' WHERE item_name = 'Glasses'").run();
db.prepare("UPDATE items SET lat = 17.2092, lng = 78.5885, photo = 'https://picsum.photos/seed/umbrella/800/600' WHERE item_name = 'Umbrella'").run();
db.prepare("UPDATE items SET lat = 17.2080, lng = 78.5868, photo = 'https://picsum.photos/seed/wristwatch/800/600' WHERE item_name = 'Watch'").run();

// Setup Multer for file uploads
const uploadDir = path.join(__dirname, "public", "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  }
});

// Helper to handle multer errors
const uploadMiddleware = (req: any, res: any, next: any) => {
  upload.single("photo")(req, res, (err: any) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ success: false, error: `Upload error: ${err.message}` });
    } else if (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
    next();
  });
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use("/uploads", express.static(uploadDir));
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "reclaim-secret-key",
      resave: false,
      saveUninitialized: false,
      cookie: { secure: false }, // Set to true if using HTTPS
    })
  );

  // --- API Routes ---

  // Auth
  app.post("/api/register", (req, res) => {
    const { name, email, password } = req.body;
    
    // Validation
    if (!name || name.length < 2 || name.length > 50) {
      return res.status(400).json({ success: false, error: "Name must be between 2 and 50 characters" });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ success: false, error: "Invalid email format" });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, error: "Password must be at least 6 characters" });
    }

    try {
      const hashedPassword = bcrypt.hashSync(password, 10);
      const result = db.prepare("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)").run(
        name,
        email,
        hashedPassword,
        "student"
      );
      res.json({ success: true, userId: result.lastInsertRowid });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  });

  app.post("/api/login", (req, res) => {
    const { email, password } = req.body;
    const user: any = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (user && bcrypt.compareSync(password, user.password)) {
      (req.session as any).userId = user.id;
      (req.session as any).role = user.role;
      res.json({ success: true, user: { id: user.id, name: user.name, role: user.role } });
    } else {
      res.status(401).json({ success: false, error: "Invalid credentials" });
    }
  });

  app.post("/api/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ success: true });
    });
  });

  app.post("/api/forgot-password", (req, res) => {
    const { email } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    
    if (user) {
      const token = Math.floor(100000 + Math.random() * 900000).toString();
      db.prepare("INSERT INTO password_resets (email, token) VALUES (?, ?)").run(email, token);
      return res.json({ success: true, token }); // Returning token directly as requested
    }
    
    res.json({ success: true }); // Don't reveal if email exists
  });

  app.post("/api/reset-password", (req, res) => {
    const { email, token, newPassword } = req.body;
    
    const resetRequest: any = db.prepare(`
      SELECT * FROM password_resets 
      WHERE email = ? AND token = ? 
      AND created_at > datetime('now', '-30 minutes')
    `).get(email, token);

    if (resetRequest) {
      const hashedPassword = bcrypt.hashSync(newPassword, 10);
      db.prepare("UPDATE users SET password = ? WHERE email = ?").run(hashedPassword, email);
      db.prepare("DELETE FROM password_resets WHERE email = ?").run(email);
      res.json({ success: true });
    } else {
      res.status(400).json({ success: false, error: "Invalid or expired token" });
    }
  });

  app.get("/api/me", (req, res) => {
    const userId = (req.session as any).userId;
    if (userId) {
      const user: any = db.prepare("SELECT id, name, email, role FROM users WHERE id = ?").get(userId);
      res.json({ success: true, user });
    } else {
      res.json({ success: false });
    }
  });

  // Items
  app.post("/api/items", uploadMiddleware, (req, res) => {
    const userId = (req.session as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const { item_name, category, sub_category, location, lat, lng, date, type, description } = req.body;
    
    // Validation
    if (!item_name || item_name.length < 2 || item_name.length > 100) {
      return res.status(400).json({ success: false, error: "Item name must be between 2 and 100 characters" });
    }
    if (!category) return res.status(400).json({ success: false, error: "Category is required" });
    if (!location) return res.status(400).json({ success: false, error: "Location is required" });
    if (!date) return res.status(400).json({ success: false, error: "Date is required" });
    if (type !== 'lost' && type !== 'found') {
      return res.status(400).json({ success: false, error: "Type must be 'lost' or 'found'" });
    }

    const photo = req.file ? `/uploads/${req.file.filename}` : null;

    const result = db.prepare(`
      INSERT INTO items (user_id, item_name, category, sub_category, location, lat, lng, date, photo, type, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(userId, item_name, category, sub_category, location, lat || null, lng || null, date, photo, type, description || null);

    const newItemId = result.lastInsertRowid;

    // Trigger Smart Matching
    triggerMatching(newItemId as number);

    res.json({ success: true, itemId: newItemId });
  });

  app.get("/api/items", (req, res) => {
    const { type, status, verification_status, keyword, category, sub_category, start_date, end_date } = req.query;
    const userId = (req.session as any).userId;
    const role = (req.session as any).role;

    let query = "SELECT items.*, users.name as reporter_name FROM items JOIN users ON items.user_id = users.id WHERE 1=1";
    const params: any[] = [];

    if (type) {
      query += " AND type = ?";
      params.push(type);
    }
    if (status) {
      query += " AND status = ?";
      params.push(status);
    }

    // Public view only shows verified items unless it's the owner or admin
    if (role === "admin") {
      if (verification_status) {
        query += " AND verification_status = ?";
        params.push(verification_status);
      }
    } else {
      // Students see verified items OR their own items
      if (userId) {
        query += " AND (verification_status = 'verified' OR items.user_id = ?)";
        params.push(userId);
      } else {
        query += " AND verification_status = 'verified'";
      }
    }

    if (keyword) {
      query += " AND (item_name LIKE ? OR location LIKE ? OR description LIKE ?)";
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }
    if (category) {
      query += " AND category = ?";
      params.push(category);
    }
    if (sub_category) {
      query += " AND sub_category = ?";
      params.push(sub_category);
    }
    if (start_date) {
      query += " AND date >= ?";
      params.push(start_date);
    }
    if (end_date) {
      query += " AND date <= ?";
      params.push(end_date);
    }

    query += " ORDER BY created_at DESC";
    const items = db.prepare(query).all(...params);
    res.json({ success: true, items });
  });

  app.post("/api/items/:id/verify", (req, res) => {
    const role = (req.session as any).role;
    if (role !== "admin") return res.status(403).json({ error: "Admin only" });

    const { status } = req.body; // 'verified', 'rejected', 'flagged'
    db.prepare("UPDATE items SET verification_status = ? WHERE id = ?").run(status, req.params.id);
    
    // Notify user
    const item: any = db.prepare("SELECT * FROM items WHERE id = ?").get(req.params.id);
    const message = `Your report for "${item.item_name}" has been ${status}.`;
    db.prepare("INSERT INTO notifications (user_id, message) VALUES (?, ?)").run(item.user_id, message);

    res.json({ success: true });
  });

  app.post("/api/items/:id/found", (req, res) => {
    const userId = (req.session as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const item: any = db.prepare("SELECT * FROM items WHERE id = ?").get(req.params.id);
    if (!item) return res.status(404).json({ error: "Item not found" });
    if (item.status === "found") return res.status(400).json({ error: "Item already marked as found" });

    // Update item status
    db.prepare("UPDATE items SET status = 'found' WHERE id = ?").run(req.params.id);

    // Award points to the finder if they are not the owner
    if (item.user_id !== userId) {
      db.prepare("UPDATE users SET points = points + 50 WHERE id = ?").run(userId);
      
      // Notify the owner
      const finder: any = db.prepare("SELECT name FROM users WHERE id = ?").get(userId);
      const message = `${finder.name} has marked your item "${item.item_name}" as found! Check your messages.`;
      db.prepare("INSERT INTO notifications (user_id, message) VALUES (?, ?)").run(item.user_id, message);
    }

    res.json({ success: true });
  });

  app.get("/api/items/:id", (req, res) => {
    const item = db.prepare("SELECT * FROM items WHERE id = ?").get(req.params.id);
    res.json({ success: true, item });
  });

  app.put("/api/items/:id", uploadMiddleware, (req, res) => {
    const userId = (req.session as any).userId;
    const role = (req.session as any).role;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const item: any = db.prepare("SELECT * FROM items WHERE id = ?").get(req.params.id);
    if (!item) return res.status(404).json({ error: "Item not found" });

    if (role !== "admin" && item.user_id !== userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const { item_name, category, sub_category, location, lat, lng, date, status, description } = req.body;
    
    const photo = req.file ? `/uploads/${req.file.filename}` : item.photo;

    db.prepare(`
      UPDATE items 
      SET item_name = ?, category = ?, sub_category = ?, location = ?, lat = ?, lng = ?, date = ?, photo = ?, status = ?, description = ?
      WHERE id = ?
    `).run(
      item_name || item.item_name, 
      category || item.category, 
      sub_category || item.sub_category,
      location || item.location, 
      lat || item.lat,
      lng || item.lng,
      date || item.date, 
      photo, 
      status || item.status, 
      description !== undefined ? description : item.description,
      req.params.id
    );

    res.json({ success: true });
  });

  app.post("/api/items/:id/verify", (req, res) => {
    const role = (req.session as any).role;
    if (role !== "admin") return res.status(403).json({ error: "Forbidden" });

    const { status } = req.body;
    const item: any = db.prepare("SELECT * FROM items WHERE id = ?").get(req.params.id);
    
    db.prepare("UPDATE items SET verification_status = ? WHERE id = ?").run(status, req.params.id);

    // Notify user
    db.prepare("INSERT INTO notifications (user_id, message) VALUES (?, ?)").run(
      item.user_id,
      `Your item "${item.item_name}" has been ${status} by admin.`
    );

    res.json({ success: true });
  });

  // Chat
  app.get("/api/messages/:itemId", (req, res) => {
    const userId = (req.session as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const messages = db.prepare(`
      SELECT messages.*, users.name as sender_name 
      FROM messages 
      JOIN users ON messages.sender_id = users.id 
      WHERE item_id = ? AND (sender_id = ? OR receiver_id = ?)
      ORDER BY created_at ASC
    `).all(req.params.itemId, userId, userId);
    res.json({ success: true, messages });
  });

  app.post("/api/messages", (req, res) => {
    const userId = (req.session as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const { item_id, receiver_id, content } = req.body;
    
    if (!content || content.trim().length === 0 || content.trim().length > 1000) {
      return res.status(400).json({ success: false, error: "Message content must be between 1 and 1000 characters" });
    }

    db.prepare(`
      INSERT INTO messages (sender_id, receiver_id, item_id, content)
      VALUES (?, ?, ?, ?)
    `).run(userId, receiver_id, item_id, content.trim());

    // Notify receiver
    db.prepare("INSERT INTO notifications (user_id, message) VALUES (?, ?)").run(
      receiver_id,
      `New message regarding item #${item_id}: "${content.substring(0, 20)}..."`
    );

    res.json({ success: true });
  });

  // Leaderboard
  app.get("/api/leaderboard", (req, res) => {
    const topUsers = db.prepare(`
      SELECT name, points 
      FROM users 
      WHERE role = 'student' 
      ORDER BY points DESC 
      LIMIT 10
    `).all();
    res.json({ success: true, topUsers });
  });

  app.delete("/api/items/:id", (req, res) => {
    const role = (req.session as any).role;
    if (role !== "admin") return res.status(403).json({ error: "Admin only" });

    db.prepare("DELETE FROM items WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  // Notifications
  app.get("/api/notifications", (req, res) => {
    const userId = (req.session as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const notifications = db.prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC").all(userId);
    res.json({ success: true, notifications });
  });

  app.post("/api/notifications/:id/read", (req, res) => {
    const userId = (req.session as any).userId;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    db.prepare("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?").run(req.params.id, userId);
    res.json({ success: true });
  });

  // --- Smart Matching Logic ---
  const genai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

  async function getAISimilarityScore(item1: any, item2: any): Promise<number> {
    try {
      const prompt = `You are a lost and found matching assistant. Rate how likely these two items are the same item on a scale of 0-100.
Item 1 (${item1.type}): Name: ${item1.item_name}, Category: ${item1.category}, Location: ${item1.location}, Description: ${item1.description || 'none'}
Item 2 (${item2.type}): Name: ${item2.item_name}, Category: ${item2.category}, Location: ${item2.location}, Description: ${item2.description || 'none'}
Reply with ONLY a number between 0 and 100. No explanation.`;

      const response = await genai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: prompt,
      });

      const scoreText = response.text.trim();
      const score = parseInt(scoreText);
      return isNaN(score) ? calculateSimilarity(item1, item2) : score;
    } catch (error) {
      console.error("Gemini API error:", error);
      return calculateSimilarity(item1, item2);
    }
  }

  async function triggerMatching(itemId: number) {
    const newItem: any = db.prepare("SELECT * FROM items WHERE id = ?").get(itemId);
    if (!newItem) return;

    const oppositeType = newItem.type === "lost" ? "found" : "lost";
    const potentialMatches: any[] = db.prepare("SELECT * FROM items WHERE type = ? AND status = 'active'").all(oppositeType);

    for (const match of potentialMatches) {
      const score = await getAISimilarityScore(newItem, match);
      if (score >= 70) {
        // Notify both users
        const message = `Possible match found for your ${newItem.type} item: ${newItem.item_name}! Check the ${oppositeType} items page. (AI Match Score: ${score}%)`;
        db.prepare("INSERT INTO notifications (user_id, message) VALUES (?, ?)").run(newItem.user_id, message);
        
        const matchMessage = `Possible match found for your ${match.type} item: ${match.item_name}! Check the ${newItem.type} items page. (AI Match Score: ${score}%)`;
        db.prepare("INSERT INTO notifications (user_id, message) VALUES (?, ?)").run(match.user_id, matchMessage);
      }
    }
  }

  function calculateSimilarity(item1: any, item2: any): number {
    let score = 0;

    // Category match (highest weight)
    if (item1.category.toLowerCase() === item2.category.toLowerCase()) {
      score += 40;
    }

    // Name keyword match
    const keywords1 = item1.item_name.toLowerCase().split(/\s+/);
    const keywords2 = item2.item_name.toLowerCase().split(/\s+/);
    
    let matches = 0;
    keywords1.forEach((k: string) => {
      if (keywords2.includes(k) && k.length > 2) matches++;
    });

    const keywordScore = (matches / Math.max(keywords1.length, keywords2.length)) * 60;
    score += keywordScore;

    return Math.min(score, 100);
  }

  // --- Vite Integration ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
