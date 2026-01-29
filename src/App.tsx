import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ThemeProvider, CssBaseline, Box, IconButton, Tooltip,
  AppBar, Toolbar, Typography
} from '@mui/material';
import { Brightness4, Brightness7 } from '@mui/icons-material';
import getTheme from './theme';
import { Sidebar } from './components/Sidebar';
import { CalendarPanel } from './components/CalendarPanel';
import { Dashboard } from './pages/Dashboard';
import { SnackbarNotification, SnackbarMessage } from './components/SnackbarNotification';

function App() {
  const [mode, setMode] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('themeMode');
    if (saved) return saved as 'light' | 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [category, setCategory] = useState('all');
  const [snackbar, setSnackbar] = useState<SnackbarMessage | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const theme = useMemo(() => getTheme(mode), [mode]);

  useEffect(() => {
    localStorage.setItem('themeMode', mode);
  }, [mode]);

  const toggleTheme = useCallback(() => {
    setMode((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const showSnackbar = useCallback((message: string, severity: 'success' | 'error' | 'warning' | 'info') => {
    setSnackbar({
      message,
      severity,
      key: Date.now(),
    });
  }, []);

  const handleSync = async () => {
    if (syncing) return;

    setSyncing(true);
    try {
      const result = await window.api.syncEmails();

      if (result.success) {
        showSnackbar('✅ 同步成功！郵件已更新', 'success');
        setRefreshTrigger(prev => prev + 1);
      } else if (result.needsAuth) {
        showSnackbar('🔐 請完成授權流程...', 'info');
      } else {
        showSnackbar(result.error || '同步失敗，請稍後重試', 'error');
      }
    } catch (error: any) {
      console.error('Sync error:', error);

      if (error.message?.includes('Credentials')) {
        showSnackbar('⚠️ 請先配置 credentials.json', 'warning');
      } else if (error.message?.includes('network') || error.message?.includes('ENOTFOUND')) {
        showSnackbar('❌ 網路連線失敗', 'error');
      } else {
        showSnackbar('❌ 同步失敗：' + (error.message || '未知錯誤'), 'error');
      }
    } finally {
      setSyncing(false);
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ display: 'flex', height: '100vh', minWidth: 1000 }}>
        <Sidebar
          currentCategory={category}
          onCategorySelect={setCategory}
          onSync={handleSync}
          syncing={syncing}
          onShowSnackbar={showSnackbar}
        />

        <Box
          component="main"
          sx={{
            flexGrow: 1,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            bgcolor: 'background.default',
          }}
        >
          {/* Elegant Top Navbar */}
          <AppBar
            position="static"
            elevation={0}
            sx={{
              bgcolor: 'background.paper',
              borderBottom: 1,
              borderColor: 'divider',
            }}
          >
            <Toolbar sx={{ minHeight: { xs: 64, sm: 70 }, px: 3, justifyContent: 'space-between' }}>
              {/* Brand Name with Gradient */}
              <Typography
                variant="h6"
                component="div"
                sx={{
                  fontWeight: 600,
                  fontSize: '1.25rem',
                  letterSpacing: '0.5px',
                  background: (theme) => `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    letterSpacing: '1px',
                  },
                }}
              >
                MailHarmony
              </Typography>

              {/* Theme Toggle */}
              <Tooltip title={mode === 'light' ? '切換至深色模式' : '切換至淺色模式'} arrow>
                <IconButton
                  onClick={toggleTheme}
                  color="primary"
                  sx={{
                    transition: 'all 0.2s ease-in-out',
                  }}
                >
                  {mode === 'light' ? <Brightness4 /> : <Brightness7 />}
                </IconButton>
              </Tooltip>
            </Toolbar>
          </AppBar>

          {/* Main Content */}
          <Box sx={{ flexGrow: 1, overflow: 'hidden', display: 'flex' }}>
            {category === 'settings' ? (
              <Box p={4}>
                <Typography variant="h5" gutterBottom fontWeight={600}>
                  設定
                </Typography>
                <Typography variant="body1" color="text.secondary">
                  主題模式：{mode === 'light' ? '淺色' : '深色'}
                </Typography>
              </Box>
            ) : (
              <Dashboard
                category={category}
                refreshTrigger={refreshTrigger}
                onShowSnackbar={showSnackbar}
              />
            )}
          </Box>
        </Box>

        <CalendarPanel />
      </Box>

      <SnackbarNotification
        snackbar={snackbar}
        onClose={() => setSnackbar(null)}
      />
    </ThemeProvider>
  );
}

export default App;
