import { app, shell } from 'electron';
import fs from 'fs';
import path from 'path';
import http from 'http';
import net from 'net';
import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { URL } from 'url';

const SCOPES = [
    'https://www.googleapis.com/auth/gmail.readonly',
    'https://www.googleapis.com/auth/calendar.events',
];

const TOKEN_PATH = path.join(app.getPath('userData'), 'token.json');

// Paths to check
const PATHS_TO_CHECK = [
    path.join(app.getPath('userData'), 'credentials.json'),
    path.join(process.cwd(), 'credentials.json'),
    path.join(app.getAppPath(), 'credentials.json')
];

export class AuthService {
    private oAuth2Client: OAuth2Client | null = null;
    private server: http.Server | null = null;
    private credentials: any = null;

    constructor() {
        this.init();
    }

    private init() {
        try {
            this.credentials = this.loadCredentials();
            if (this.credentials) {
                console.log('credentials 完整物件:', JSON.stringify(this.credentials, null, 2));

                const installed = this.credentials.installed || this.credentials.web;
                if (!installed) {
                    console.error('Invalid credentials format: missing "installed" or "web" property');
                    return;
                }

                const { client_secret, client_id } = installed;

                // Initial setup with a placeholder or default port. 
                // We will update the redirect_uri dynamically when starting the flow.
                this.oAuth2Client = new google.auth.OAuth2(
                    client_id,
                    client_secret,
                    'http://localhost:3000/callback'
                );

                this.oAuth2Client.on('tokens', (tokens) => {
                    if (tokens.refresh_token) {
                        console.log('Refresh token received');
                    }
                    console.log('Access token received');
                    this.saveToken(tokens);
                });
            }
        } catch (error) {
            console.error('Error initializing AuthService:', error);
        }
    }

    private loadCredentials(): any {
        for (const p of PATHS_TO_CHECK) {
            if (fs.existsSync(p)) {
                console.log('Reading credentials from:', p);
                try {
                    return JSON.parse(fs.readFileSync(p, 'utf-8'));
                } catch (e) {
                    console.error(`Failed to parse credentials at ${p}:`, e);
                }
            }
        }

        const msg = `憑證未找到！已檢查以下路徑：\n${PATHS_TO_CHECK.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n請放置正確檔案並重啟。`;
        console.error(msg);
        return null; // Will trigger error in authorize()
    }

    async authorize(): Promise<boolean> {
        if (!this.oAuth2Client) {
            this.init();
            if (!this.oAuth2Client) {
                const msg = `憑證未找到！已檢查以下路徑：\n${PATHS_TO_CHECK.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n請放置正確檔案並重啟。`;
                throw new Error(msg);
            }
        }

        if (fs.existsSync(TOKEN_PATH)) {
            try {
                const token = JSON.parse(fs.readFileSync(TOKEN_PATH, 'utf-8'));
                this.oAuth2Client.setCredentials(token);
                return true;
            } catch (err) {
                console.error('Invalid token file, deleting:', err);
                fs.unlinkSync(TOKEN_PATH);
            }
        }

        return this.startNewAuthFlow();
    }

    private async findAvailablePort(startPort: number): Promise<number> {
        const isPortAvailable = (port: number) => {
            return new Promise<boolean>((resolve) => {
                const server = net.createServer();
                server.once('error', () => resolve(false));
                server.once('listening', () => {
                    server.close();
                    resolve(true);
                });
                server.listen(port, '127.0.0.1');
            });
        };

        for (let port = startPort; port <= startPort + 10; port++) {
            if (await isPortAvailable(port)) {
                return port;
            }
        }
        throw new Error(`No available ports found between ${startPort} and ${startPort + 10}`);
    }

    private async startNewAuthFlow(): Promise<boolean> {
        return new Promise(async (resolve, reject) => {
            if (!this.oAuth2Client) return reject(new Error('OAuth client not initialized'));

            let port = 3000;
            try {
                port = await this.findAvailablePort(3000);
                console.log('使用 port:', port);
            } catch (e: any) {
                return reject(new Error(`無法找到可用 Port: ${e.message}`));
            }

            const redirectUri = `http://localhost:${port}/callback`;

            // Dynamically update the redirect URI for this flow
            // We need to re-instantiate or set it. 
            // Setting _redirectUri directly is a hack, but public setter might not exist on all versions.
            // Re-instantiating is safer.
            const installed = this.credentials.installed || this.credentials.web;
            this.oAuth2Client = new google.auth.OAuth2(
                installed.client_id,
                installed.client_secret,
                redirectUri
            );
            // Re-attach listener since we created a new instance
            this.oAuth2Client.on('tokens', (tokens) => {
                this.saveToken(tokens);
            });

            console.log('Generating Auth URL with PKCE...');
            console.log('authUrl client_id:', this.oAuth2Client._clientId);
            console.log('Redirect URI:', redirectUri);

            const authUrl = this.oAuth2Client.generateAuthUrl({
                access_type: 'offline',
                scope: SCOPES,
                include_granted_scopes: true
            });
            console.log('authUrl:', authUrl);

            this.server = http.createServer(async (req, res) => {
                try {
                    if (req.url?.startsWith('/callback')) {
                        const urlParams = new URL(req.url, `http://localhost:${port}`);
                        const code = urlParams.searchParams.get('code');
                        const error = urlParams.searchParams.get('error');

                        if (error) {
                            console.error('Callback received error:', error);
                            res.writeHead(400);
                            res.end(`Authentication failed: ${error}`);
                            reject(new Error(`Authentication failed: ${error}`));
                            return;
                        }

                        if (code) {
                            console.log('Code received. Exchanging for tokens...');
                            try {
                                const { tokens } = await this.oAuth2Client!.getToken(code);
                                this.oAuth2Client!.setCredentials(tokens);
                                this.saveToken(tokens);

                                res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
                                res.end('<h1>Login successful!</h1><p>You can close this window and return to MailHarmony.</p><script>window.close()</script>');

                                this.closeServer();
                                resolve(true);
                            } catch (tokenError: any) {
                                console.error('Error exchanging code for token:', tokenError);
                                const errorDesc = tokenError.response?.data?.error_description || tokenError.message;
                                res.writeHead(500);
                                res.end(`Token exchange failed: ${errorDesc}`);
                                reject(new Error(errorDesc));
                            }
                        } else {
                            res.writeHead(400);
                            res.end('Authentication failed: No code provided.');
                            reject(new Error('No code provided'));
                        }
                    }
                } catch (e) {
                    console.error('Error during callback:', e);
                    res.writeHead(500);
                    res.end('Authentication error');
                    reject(e);
                }
            });

            this.server.listen(port, () => {
                console.log(`Auth server listening on port ${port}`);
                shell.openExternal(authUrl);
            });

            this.server.on('error', (e) => {
                console.error('Server error:', e);
                reject(e);
            });
        });
    }

    private saveToken(tokens: any) {
        fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));
        console.log('Token saved to:', TOKEN_PATH);
    }

    private closeServer() {
        if (this.server) {
            this.server.close();
            this.server = null;
        }
    }

    getClient(): OAuth2Client | null {
        return this.oAuth2Client;
    }

    logout() {
        if (fs.existsSync(TOKEN_PATH)) {
            fs.unlinkSync(TOKEN_PATH);
        }
        this.oAuth2Client = null;
        this.init();
        console.log('Logged out, token deleted');
    }

    isAuthenticated(): boolean {
        return fs.existsSync(TOKEN_PATH);
    }

    async getUserEmail(): Promise<string | null> {
        if (!this.oAuth2Client) return null;
        try {
            const token = this.oAuth2Client.credentials;
            if (token.id_token) {
                const payload = await this.oAuth2Client.verifyIdToken({
                    idToken: token.id_token,
                    audience: this.oAuth2Client._clientId
                });
                return payload.getPayload()?.email || null;
            }

            const oauth2 = google.oauth2({ version: 'v2', auth: this.oAuth2Client });
            const userInfo = await oauth2.userinfo.get();
            return userInfo.data.email || null;
        } catch (error) {
            console.error('Error getting user email:', error);
            return null;
        }
    }
}

export const authService = new AuthService();
