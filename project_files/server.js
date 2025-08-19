const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET = process.env.JWT_SECRET || "secret";

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Datenbank
const db = new sqlite3.Database('./pos.db');

// Tabellen erstellen falls nicht existiert
db.serialize(() => {
  db.run("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT, password TEXT, role TEXT)");
  db.run("CREATE TABLE IF NOT EXISTS sales (id INTEGER PRIMARY KEY, user_id INTEGER, amount REAL, date TEXT)");
});

// Default-User anlegen wenn leer
db.get("SELECT COUNT(*) as count FROM users", (err, row) => {
  if (row.count === 0) {
    const salt = bcrypt.genSaltSync(10);
    const adminPass = bcrypt.hashSync("Dangducqb123", salt);
    db.run("INSERT INTO users (username, password, role) VALUES (?, ?, ?)", ["Dee Studio", adminPass, "admin"]);
    ["Moni","Trang","Bien","Huu","No"].forEach(name => {
      const pass = bcrypt.hashSync("changeme", salt);
      db.run("INSERT INTO users (username, password, role) VALUES (?, ?, ?)", [name, pass, "employee"]);
    });
    console.log("Default-Benutzer angelegt");
  }
});

// Login Endpoint
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  db.get("SELECT * FROM users WHERE username = ?", [username], (err, user) => {
    if (!user) return res.status(401).json({error: "User not found"});
    if (!bcrypt.compareSync(password, user.password)) return res.status(401).json({error: "Invalid password"});
    const token = jwt.sign({id: user.id, role: user.role, username: user.username}, SECRET, {expiresIn: '8h'});
    res.json({token});
  });
});

// Test protected route
app.get('/api/me', (req, res) => {
  const auth = req.headers['authorization'];
  if (!auth) return res.status(403).json({error:"No token"});
  try {
    const decoded = jwt.verify(auth.split(' ')[1], SECRET);
    res.json({user: decoded});
  } catch(e) {
    res.status(403).json({error:"Invalid token"});
  }
});

// Start Server
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
