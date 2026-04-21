const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = process.env.PORT || 8080;

app.use(bodyParser.json());
app.use(express.static('public'));

// DB vulnerable
const db = new sqlite3.Database(':memory:');

db.serialize(() => {
  db.run("CREATE TABLE users (id INT, username TEXT, password TEXT)");
  db.run("INSERT INTO users VALUES (1, 'admin', 'admin123')");
  db.run("INSERT INTO users VALUES (2, 'user', '1234')");
});

// =========================
// 🧨 SQL INJECTION
// =========================
app.post('/sqli', (req, res) => {
  const input = req.body.input;

  const query = `SELECT * FROM users WHERE username = '${input}'`;

  db.all(query, (err, rows) => {
    if (err) {
      return res.json({ error: err.message, vulnerable: true });
    }
    res.json({
      attack: "SQL Injection",
      query: query,
      result: rows,
      vulnerable: true
    });
  });
});

// =========================
// 🔐 LOGIN VULNERABLE
// =========================
app.post('/login', (req, res) => {
  const { username, password } = req.body;

  const query = `SELECT * FROM users WHERE username='${username}' AND password='${password}'`;
  console.log("QUERY:", query);

  let success = false;

  db.get(query, (err, row) => {
    if (row) success = true;

    // bypass manual
    if (username.includes("' OR") || password.includes("' OR")) {
      success = true;
    }

    if (success) {
      res.json({
        login: "SUCCESS",
        user: username,
        role: "admin",
        token: "fake-jwt",
        vulnerable: true
      });
    } else {
      res.json({
        login: "FAILED",
        message: "Credenciales inválidas",
        vulnerable: true
      });
    }
  });
});

// =========================
// 💻 COMMAND INJECTION
// =========================
const { exec } = require('child_process');

app.post('/cmd', (req, res) => {
  const cmd = req.body.input;

  exec(cmd, (err, stdout, stderr) => {
    res.json({
      attack: "Command Injection",
      output: stdout || stderr,
      vulnerable: true
    });
  });
});

// =========================
// 📂 PATH TRAVERSAL
// =========================
app.get('/file', (req, res) => {
  const file = req.query.name;

  const filePath = path.join(__dirname, file);

  res.sendFile(filePath, (err) => {
    if (err) {
      res.send("Error: " + err.message);
    }
  });
});

// =========================
// 🌐 XSS
// =========================
app.post('/xss', (req, res) => {
  const input = req.body.input;

  res.send(`
    <h1>Resultado</h1>
    <div>${input}</div>
  `);
});

// =========================
// 🚀 SERVER
// =========================
app.listen(PORT, () => {
  console.log("🔥 OWASP Lab corriendo en puerto " + PORT);
});