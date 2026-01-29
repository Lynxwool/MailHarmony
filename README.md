# MailHarmony 📧

**智能郵件整理與行事曆同步工具**

自動分類 Gmail 郵件、生成摘要、提取事件並同步至 Google Calendar 的桌面應用程式。

---

## ✨ 核心功能

- 🔄 **自動同步**：定時拉取 Gmail 郵件（過去7天）
- 🏷️ **智能分類**：緊急 / 購物 / 社交 / 工作（基於 NLP）
- 📝 **摘要生成**：每封郵件 300 字內重點摘要
- 📅 **事件提取**：自動識別會議時間並同步至 Calendar
- 🌓 **深/淺主題**：舒適的視覺體驗
- 🔒 **本地優先**：所有處理在本地進行，保護隱私

---

## 🚀 快速開始

### 安裝依賴

```bash
npm install
```

### 啟動應用

```bash
npm run dev
```

---

## 🔑 Google OAuth 設定（必需）

### 1. 建立 Google Cloud 專案

1. 前往 [Google Cloud Console](https://console.cloud.google.com/)
2. 建立新專案或選擇現有專案
3. 啟用 **Gmail API** 和 **Google Calendar API**

### 2. 建立 OAuth 憑證

1. 導航至 **APIs & Services** > **Credentials**
2. 點擊 **Create Credentials** > **OAuth client ID**
3. 選擇應用程式類型：**Desktop app**
4. 下載 JSON 檔案

### 3. 配置憑證

**方式一：放置於應用程式資料目錄（推薦）**
```bash
# macOS
~/Library/Application Support/mail-harmony/credentials.json

# Windows
%APPDATA%/mail-harmony/credentials.json

# Linux
~/.config/mail-harmony/credentials.json
```

**方式二：使用專案根目錄的模板**
1. 複製 `credentials.json.template` 為 `credentials.json`
2. 填入您的 `client_id` 和 `client_secret`
Google Client ID: [已移除 - 請使用自己的憑證]
Google Client Secret: [已移除 - 請使用自己的憑證]
3. 應用程式會自動讀取此檔案 (放置後請重啟應用)
4. 若 Port 3000 被佔用，應用程式會自動嘗試 3000-3010 範圍內的可用 Port。

### 4. 首次授權

1. 啟動應用程式
2. 點擊側邊欄的 **Sync** 按鈕
3. 瀏覽器會自動開啟授權頁面
4. 登入 Google 帳號並授權
5. 完成後關閉瀏覽器，回到應用程式

---

## 🛠️ 技術架構

### 前端
- **React 18** + **TypeScript**
- **Material-UI** (深/淺主題)
- **Vite** 構建工具

### 後端
- **Electron** 主進程
- **SQLite** 本地資料庫（better-sqlite3）
- **googleapis** Gmail & Calendar API
- **compromise.js** NLP 文本分析

---

## 📂 專案結構

```
MailHarmony/
├── electron/
│   ├── main.ts              # 主進程入口
│   ├── preload.ts          # IPC 橋接
│   ├── ipcHandlers.ts      # IPC 方法定義
│   └── services/
│       ├── authService.ts   # OAuth 認證
│       ├── mailService.ts   # Gmail API
│       ├── nlpService.ts    # 分類與摘要
│       ├── dbService.ts     # SQLite 資料庫
│       └── syncService.ts   # 同步協調器
├── src/
│   ├── App.tsx              # 主布局
│   ├── theme.ts             # MUI 主題
│   ├── components/
│   │   ├── Sidebar.tsx      # 導航側邊欄
│   │   └── CalendarPanel.tsx # 行事曆預覽
│   └── pages/
│       └── Dashboard.tsx    # 郵件列表與詳情
└── vite.config.ts          # Vite 配置
```

---

## 🐛 常見問題

### 1. **記憶體溢出錯誤**

**症狀**：`JavaScript heap out of memory`

**解決方案**：已在腳本中配置 4GB 堆記憶體限制
```json
"dev": "cross-env NODE_OPTIONS=--max-old-space-size=4096 vite"
```

如仍遇到問題，可手動增加：
```bash
NODE_OPTIONS=--max-old-space-size=8192 npm run dev
```

### 2. **找不到憑證檔案**

**症狀**：`Credentials file not found`

**解決方案**：
- 確認 `credentials.json` 已放置於正確位置
- 檢查檔案權限（需可讀）
- 參考上方 OAuth 設定步驟

### 3. **同步失敗**

**症狀**：點擊 Sync 無反應

**檢查**：
1. 網路連線是否正常
2. OAuth token 是否有效（檢查 `token.json`）
3. 瀏覽器控制台是否有錯誤訊息

---

## 📊 分類規則

| 類別 | 關鍵字 | 圖示 |
|------|--------|------|
| 🔴 緊急 | urgent, ASAP, immediately | PriorityHigh |
| 🛒 購物 | order, receipt, invoice | ShoppingCart |
| 👥 社交 | invite, party, friend | People |
| 💼 工作 | meeting, report, project, task | Work |

*可在設定頁面自訂規則*

---

## 🚧 開發中功能

- [ ] 自動同步排程（node-cron）
- [ ] 行事曆事件確認對話框
- [ ] 自訂分類規則介面
- [ ] 桌面通知
- [ ] 搜尋功能
- [ ] i18n 多語言支援

---

## 📄 授權

MIT License

---

## 🙏 致謝

- [Electron](https://www.electronjs.org/)
- [Material-UI](https://mui.com/)
- [googleapis](https://github.com/googleapis/google-api-nodejs-client)
- [compromise.js](https://github.com/spencermountain/compromise)
