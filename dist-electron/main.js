var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
import { app, shell, ipcMain, BrowserWindow } from "electron";
import { fileURLToPath } from "node:url";
import path$1 from "node:path";
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import http from "http";
import net from "net";
import { google } from "googleapis";
import { URL } from "url";
import nlp from "compromise";
const dbPath = path.join(app.getPath("userData"), "mailharmony.db");
let db;
function getDb() {
  if (!db) {
    throw new Error("Database not initialized");
  }
  return db;
}
function initDB() {
  try {
    db = new Database(dbPath);
    db.pragma("journal_mode = WAL");
    db.exec(`
      CREATE TABLE IF NOT EXISTS emails (
        id TEXT PRIMARY KEY,
        threadId TEXT,
        subject TEXT,
        sender TEXT,
        snippet TEXT,
        body_summary TEXT,
        full_body TEXT,
        received_at INTEGER,
        category TEXT,
        is_processed INTEGER DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        email_id TEXT,
        summary TEXT,
        description TEXT,
        start_time TEXT,
        end_time TEXT,
        status TEXT DEFAULT 'suggested',
        FOREIGN KEY(email_id) REFERENCES emails(id)
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT
      );
    `);
    console.log("Database initialized at", dbPath);
  } catch (error) {
    console.error("Failed to initialize database:", error);
    throw error;
  }
}
class DBService {
  constructor() {
  }
  emailExists(id) {
    const db2 = getDb();
    try {
      const stmt = db2.prepare("SELECT 1 FROM emails WHERE id = ?");
      return !!stmt.get(id);
    } catch (e) {
      console.warn("Checking email existence failed", e);
      return false;
    }
  }
  saveEmail(email) {
    const db2 = getDb();
    const stmt = db2.prepare(`
      INSERT OR REPLACE INTO emails (id, threadId, subject, sender, snippet, body_summary, received_at, category, is_processed)
      VALUES (@id, @threadId, @subject, @sender, @snippet, @body_summary, @received_at, @category, 0)
    `);
    stmt.run(email);
  }
  getEmails(category) {
    const db2 = getDb();
    if (category === "all") {
      return db2.prepare("SELECT * FROM emails ORDER BY received_at DESC LIMIT 100").all();
    }
    return db2.prepare("SELECT * FROM emails WHERE category = ? ORDER BY received_at DESC LIMIT 100").all(category);
  }
}
const dbService = new DBService();
const SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/calendar.events"
];
const TOKEN_PATH = path.join(app.getPath("userData"), "token.json");
const PATHS_TO_CHECK = [
  path.join(app.getPath("userData"), "credentials.json"),
  path.join(process.cwd(), "credentials.json"),
  path.join(app.getAppPath(), "credentials.json")
];
class AuthService {
  constructor() {
    __publicField(this, "oAuth2Client", null);
    __publicField(this, "server", null);
    __publicField(this, "credentials", null);
    this.init();
  }
  init() {
    try {
      this.credentials = this.loadCredentials();
      if (this.credentials) {
        console.log("credentials 完整物件:", JSON.stringify(this.credentials, null, 2));
        const installed = this.credentials.installed || this.credentials.web;
        if (!installed) {
          console.error('Invalid credentials format: missing "installed" or "web" property');
          return;
        }
        const { client_secret, client_id } = installed;
        this.oAuth2Client = new google.auth.OAuth2(
          client_id,
          client_secret,
          "http://localhost:3000/callback"
        );
        this.oAuth2Client.on("tokens", (tokens) => {
          if (tokens.refresh_token) {
            console.log("Refresh token received");
          }
          console.log("Access token received");
          this.saveToken(tokens);
        });
      }
    } catch (error) {
      console.error("Error initializing AuthService:", error);
    }
  }
  loadCredentials() {
    for (const p of PATHS_TO_CHECK) {
      if (fs.existsSync(p)) {
        console.log("Reading credentials from:", p);
        try {
          return JSON.parse(fs.readFileSync(p, "utf-8"));
        } catch (e) {
          console.error(`Failed to parse credentials at ${p}:`, e);
        }
      }
    }
    const msg = `憑證未找到！已檢查以下路徑：
${PATHS_TO_CHECK.map((p, i) => `${i + 1}. ${p}`).join("\n")}
請放置正確檔案並重啟。`;
    console.error(msg);
    return null;
  }
  async authorize() {
    if (!this.oAuth2Client) {
      this.init();
      if (!this.oAuth2Client) {
        const msg = `憑證未找到！已檢查以下路徑：
${PATHS_TO_CHECK.map((p, i) => `${i + 1}. ${p}`).join("\n")}
請放置正確檔案並重啟。`;
        throw new Error(msg);
      }
    }
    if (fs.existsSync(TOKEN_PATH)) {
      try {
        const token = JSON.parse(fs.readFileSync(TOKEN_PATH, "utf-8"));
        this.oAuth2Client.setCredentials(token);
        return true;
      } catch (err) {
        console.error("Invalid token file, deleting:", err);
        fs.unlinkSync(TOKEN_PATH);
      }
    }
    return this.startNewAuthFlow();
  }
  async findAvailablePort(startPort) {
    const isPortAvailable = (port) => {
      return new Promise((resolve) => {
        const server = net.createServer();
        server.once("error", () => resolve(false));
        server.once("listening", () => {
          server.close();
          resolve(true);
        });
        server.listen(port, "127.0.0.1");
      });
    };
    for (let port = startPort; port <= startPort + 10; port++) {
      if (await isPortAvailable(port)) {
        return port;
      }
    }
    throw new Error(`No available ports found between ${startPort} and ${startPort + 10}`);
  }
  async startNewAuthFlow() {
    return new Promise(async (resolve, reject) => {
      if (!this.oAuth2Client) return reject(new Error("OAuth client not initialized"));
      let port = 3e3;
      try {
        port = await this.findAvailablePort(3e3);
        console.log("使用 port:", port);
      } catch (e) {
        return reject(new Error(`無法找到可用 Port: ${e.message}`));
      }
      const redirectUri = `http://localhost:${port}/callback`;
      const installed = this.credentials.installed || this.credentials.web;
      this.oAuth2Client = new google.auth.OAuth2(
        installed.client_id,
        installed.client_secret,
        redirectUri
      );
      this.oAuth2Client.on("tokens", (tokens) => {
        this.saveToken(tokens);
      });
      console.log("Generating Auth URL with PKCE...");
      console.log("authUrl client_id:", this.oAuth2Client._clientId);
      console.log("Redirect URI:", redirectUri);
      const authUrl = this.oAuth2Client.generateAuthUrl({
        access_type: "offline",
        scope: SCOPES,
        include_granted_scopes: true
      });
      console.log("authUrl:", authUrl);
      this.server = http.createServer(async (req, res) => {
        var _a, _b, _c;
        try {
          if ((_a = req.url) == null ? void 0 : _a.startsWith("/callback")) {
            const urlParams = new URL(req.url, `http://localhost:${port}`);
            const code = urlParams.searchParams.get("code");
            const error = urlParams.searchParams.get("error");
            if (error) {
              console.error("Callback received error:", error);
              res.writeHead(400);
              res.end(`Authentication failed: ${error}`);
              reject(new Error(`Authentication failed: ${error}`));
              return;
            }
            if (code) {
              console.log("Code received. Exchanging for tokens...");
              try {
                const { tokens } = await this.oAuth2Client.getToken(code);
                this.oAuth2Client.setCredentials(tokens);
                this.saveToken(tokens);
                res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
                res.end("<h1>Login successful!</h1><p>You can close this window and return to MailHarmony.</p><script>window.close()<\/script>");
                this.closeServer();
                resolve(true);
              } catch (tokenError) {
                console.error("Error exchanging code for token:", tokenError);
                const errorDesc = ((_c = (_b = tokenError.response) == null ? void 0 : _b.data) == null ? void 0 : _c.error_description) || tokenError.message;
                res.writeHead(500);
                res.end(`Token exchange failed: ${errorDesc}`);
                reject(new Error(errorDesc));
              }
            } else {
              res.writeHead(400);
              res.end("Authentication failed: No code provided.");
              reject(new Error("No code provided"));
            }
          }
        } catch (e) {
          console.error("Error during callback:", e);
          res.writeHead(500);
          res.end("Authentication error");
          reject(e);
        }
      });
      this.server.listen(port, () => {
        console.log(`Auth server listening on port ${port}`);
        shell.openExternal(authUrl);
      });
      this.server.on("error", (e) => {
        console.error("Server error:", e);
        reject(e);
      });
    });
  }
  saveToken(tokens) {
    fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));
    console.log("Token saved to:", TOKEN_PATH);
  }
  closeServer() {
    if (this.server) {
      this.server.close();
      this.server = null;
    }
  }
  getClient() {
    return this.oAuth2Client;
  }
  logout() {
    if (fs.existsSync(TOKEN_PATH)) {
      fs.unlinkSync(TOKEN_PATH);
    }
    this.oAuth2Client = null;
    this.init();
    console.log("Logged out, token deleted");
  }
  isAuthenticated() {
    return fs.existsSync(TOKEN_PATH);
  }
  async getUserEmail() {
    var _a;
    if (!this.oAuth2Client) return null;
    try {
      const token = this.oAuth2Client.credentials;
      if (token.id_token) {
        const payload = await this.oAuth2Client.verifyIdToken({
          idToken: token.id_token,
          audience: this.oAuth2Client._clientId
        });
        return ((_a = payload.getPayload()) == null ? void 0 : _a.email) || null;
      }
      const oauth2 = google.oauth2({ version: "v2", auth: this.oAuth2Client });
      const userInfo = await oauth2.userinfo.get();
      return userInfo.data.email || null;
    } catch (error) {
      console.error("Error getting user email:", error);
      return null;
    }
  }
}
const authService = new AuthService();
class MailService {
  async getRecentEmails(days = 7) {
    const auth = authService.getClient();
    if (!auth) throw new Error("Not authenticated");
    const gmail = google.gmail({ version: "v1", auth });
    const oneWeekAgo = /* @__PURE__ */ new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - days);
    const seconds = Math.floor(oneWeekAgo.getTime() / 1e3);
    try {
      const res = await gmail.users.messages.list({
        userId: "me",
        q: `after:${seconds}`,
        maxResults: 50
        // Limit for performance demo
      });
      const messages = res.data.messages || [];
      if (messages.length === 0) return [];
      console.log(`Found ${messages.length} messages`);
      const emailDetails = await Promise.all(
        messages.map(async (msg) => {
          try {
            const detail = await gmail.users.messages.get({
              userId: "me",
              id: msg.id,
              format: "full"
            });
            return this.parseEmail(detail.data);
          } catch (e) {
            console.error(`Failed to fetch message ${msg.id}`, e);
            return null;
          }
        })
      );
      return emailDetails.filter((e) => e !== null);
    } catch (error) {
      console.error("Error fetching emails:", error);
      throw error;
    }
  }
  parseEmail(data) {
    var _a, _b, _c;
    const headers = ((_a = data.payload) == null ? void 0 : _a.headers) || [];
    const subject = ((_b = headers.find((h) => h.name.toLowerCase() === "subject")) == null ? void 0 : _b.value) || "(No Subject)";
    const sender = ((_c = headers.find((h) => h.name.toLowerCase() === "from")) == null ? void 0 : _c.value) || "Unknown";
    let body = data.snippet || "";
    return {
      id: data.id,
      threadId: data.threadId,
      snippet: data.snippet,
      internalDate: data.internalDate,
      payload: data.payload,
      subject,
      sender,
      body_summary: body,
      received_at: parseInt(data.internalDate, 10)
    };
  }
}
const mailService = new MailService();
function classifyEmail(subject, body, _sender) {
  const text = (subject + " " + body).toLowerCase();
  const doc = nlp(text);
  if (doc.has("urgent") || doc.has("asap") || doc.has("immediately")) {
    return "urgent";
  }
  if (doc.has("order") || doc.has("receipt") || doc.has("invoice") || doc.has("confirming order")) {
    return "shopping";
  }
  if (doc.has("invite") || doc.has("party") || doc.has("friend") || doc.has("beer") || doc.has("dinner")) {
    return "social";
  }
  if (doc.has("meeting") || doc.has("report") || doc.has("project") || doc.has("deadline") || doc.has("client")) {
    return "work";
  }
  return "work";
}
function generateSummary(body) {
  const doc = nlp(body);
  const sentences = doc.sentences().out("array");
  const importantSentences = sentences.filter((s) => {
    const d = nlp(s);
    return d.has("#Money") || d.has("#Date");
  });
  const firstFew = sentences.slice(0, 3);
  const summarySet = /* @__PURE__ */ new Set([...firstFew, ...importantSentences]);
  return Array.from(summarySet).join(" ").slice(0, 300);
}
function extractEvents(subject, body) {
  const doc = nlp(body);
  const dates = doc.dates().json();
  if (dates.length > 0) {
    return dates.map((d) => ({
      summary: subject,
      start: d.date
      // compromise date object
    }));
  }
  return [];
}
class SyncService {
  async sync(mainWindow) {
    try {
      console.log("Starting sync...");
      const emails = await mailService.getRecentEmails(7);
      console.log(`Fetched ${emails.length} emails`);
      let newCount = 0;
      const proposedEvents = [];
      for (const email of emails) {
        if (dbService.emailExists(email.id)) {
          continue;
        }
        const category = classifyEmail(email.subject || "", email.body_summary || "", email.sender || "");
        const summary = generateSummary(email.body_summary || email.snippet || "");
        const events = extractEvents(email.subject || "", email.body_summary || email.snippet || "");
        dbService.saveEmail({
          id: email.id,
          subject: email.subject || "",
          sender: email.sender || "",
          snippet: email.snippet || "",
          body_summary: summary,
          category,
          received_at: email.received_at || Date.now()
        });
        newCount++;
        if (events && events.length > 0) {
          events.forEach((e) => {
            proposedEvents.push({
              originalEmailId: email.id,
              ...e
            });
          });
        }
      }
      console.log(`Sync complete. ${newCount} new emails saved.`);
      if (mainWindow) {
        mainWindow.webContents.send("sync-complete", { newCount });
      }
      if (proposedEvents.length > 0 && mainWindow) {
        proposedEvents.forEach((event) => {
          mainWindow.webContents.send("confirm-event-creation", event);
        });
      }
      return { newCount, proposedEvents };
    } catch (error) {
      console.error("Sync failed:", error);
      if (mainWindow) {
        mainWindow.webContents.send("sync-error", error.message);
      }
      throw error;
    }
  }
}
const syncService = new SyncService();
class CalendarService {
  async createEvent(event) {
    const auth = authService.getClient();
    if (!auth) throw new Error("Not authenticated");
    const calendar = google.calendar({ version: "v3", auth });
    try {
      const res = await calendar.events.insert({
        calendarId: "primary",
        requestBody: event
      });
      console.log("Event created:", res.data.htmlLink);
      return res.data;
    } catch (error) {
      console.error("Error creating calendar event:", error);
      throw error;
    }
  }
  async listUpcomingEvents(maxResults = 10) {
    const auth = authService.getClient();
    if (!auth) throw new Error("Not authenticated");
    const calendar = google.calendar({ version: "v3", auth });
    try {
      const res = await calendar.events.list({
        calendarId: "primary",
        timeMin: (/* @__PURE__ */ new Date()).toISOString(),
        maxResults,
        singleEvents: true,
        orderBy: "startTime"
      });
      return res.data.items || [];
    } catch (error) {
      console.error("Error listing events:", error);
      throw error;
    }
  }
}
const calendarService = new CalendarService();
function registerIpcHandlers() {
  ipcMain.handle("login-google", async () => {
    var _a, _b;
    try {
      await authService.authorize();
      const email = await authService.getUserEmail();
      return { success: true, email };
    } catch (error) {
      console.error("Login failed:", error);
      let errorMessage = error.message;
      if ((_b = (_a = error.response) == null ? void 0 : _a.data) == null ? void 0 : _b.error_description) {
        errorMessage = error.response.data.error_description;
      }
      if (errorMessage.includes("No credentials found")) {
        return { success: false, error: "Credentials missing. Check README." };
      }
      return { success: false, error: errorMessage };
    }
  });
  ipcMain.handle("logout-google", async () => {
    try {
      authService.logout();
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("get-user", async () => {
    if (authService.isAuthenticated()) {
      const email = await authService.getUserEmail();
      return { isAuthenticated: true, email };
    }
    return { isAuthenticated: false };
  });
  ipcMain.handle("sync-emails", async (event) => {
    try {
      const win2 = BrowserWindow.fromWebContents(event.sender);
      const result = await syncService.sync(win2 || void 0);
      return { success: true, ...result };
    } catch (error) {
      console.error("Sync error:", error);
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("confirm-event", async (_, eventDetails) => {
    try {
      const res = await calendarService.createEvent(eventDetails);
      return { success: true, link: res.htmlLink };
    } catch (error) {
      console.error("Create event error:", error);
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("get-emails", async (_, category) => {
    try {
      return dbService.getEmails(category);
    } catch (error) {
      console.error("Get emails error:", error);
      return [];
    }
  });
}
const __dirname$1 = path$1.dirname(fileURLToPath(import.meta.url));
process.env.APP_ROOT = path$1.join(__dirname$1, "..");
const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];
const MAIN_DIST = path$1.join(process.env.APP_ROOT, "dist-electron");
const RENDERER_DIST = path$1.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path$1.join(process.env.APP_ROOT, "public") : RENDERER_DIST;
let win;
function createWindow() {
  win = new BrowserWindow({
    icon: path$1.join(process.env.VITE_PUBLIC, "electron-vite.svg"),
    webPreferences: {
      preload: path$1.join(__dirname$1, "preload.mjs")
      // Note: vite builds preload.ts to preload.mjs usuallly
    },
    minWidth: 800,
    minHeight: 600,
    titleBarStyle: "hiddenInset"
  });
  win.webContents.on("did-finish-load", () => {
    win == null ? void 0 : win.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString());
  });
  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path$1.join(RENDERER_DIST, "index.html"));
  }
}
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
    win = null;
  }
});
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
app.whenReady().then(() => {
  initDB();
  registerIpcHandlers();
  createWindow();
});
export {
  MAIN_DIST,
  RENDERER_DIST,
  VITE_DEV_SERVER_URL
};
