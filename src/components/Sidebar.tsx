import React, { useEffect, useState } from 'react';
import {
    Drawer, List, ListItem, ListItemButton, ListItemIcon, ListItemText,
    Divider, IconButton, Box, Typography, CircularProgress, Tooltip,
    Button, Avatar
} from '@mui/material';
import {
    Inbox as InboxIcon,
    PriorityHigh as UrgentIcon,
    Work as WorkIcon,
    ShoppingCart as ShopIcon,
    People as SocialIcon,
    Settings as SettingsIcon,
    Sync as SyncIcon,
    Google as GoogleIcon,
    Logout as LogoutIcon
} from '@mui/icons-material';

const drawerWidth = 260;

interface SidebarProps {
    currentCategory: string;
    onCategorySelect: (category: string) => void;
    onSync: () => void;
    syncing?: boolean;
    onShowSnackbar?: (message: string, severity: 'success' | 'error' | 'warning' | 'info') => void;
}

const categories = [
    { id: 'all', label: 'Inbox', icon: <InboxIcon />, color: 'primary' as const },
    { id: 'urgent', label: 'Urgent', icon: <UrgentIcon />, color: 'error' as const },
    { id: 'work', label: 'Work', icon: <WorkIcon />, color: 'primary' as const },
    { id: 'shopping', label: 'Shopping', icon: <ShopIcon />, color: 'secondary' as const },
    { id: 'social', label: 'Social', icon: <SocialIcon />, color: 'success' as const },
];

export const Sidebar: React.FC<SidebarProps> = ({
    currentCategory,
    onCategorySelect,
    onSync,
    syncing = false,
    onShowSnackbar
}) => {
    const [userEmail, setUserEmail] = useState<string | null>(null);
    const [loadingAuth, setLoadingAuth] = useState(false);

    useEffect(() => {
        checkAuth();
    }, []);

    const checkAuth = async () => {
        try {
            const res = await window.api.getUser();
            if (res.isAuthenticated) {
                setUserEmail(res.email);
            } else {
                setUserEmail(null);
            }
        } catch (e) {
            console.error(e);
        }
    };

    const handleLogin = async () => {
        setLoadingAuth(true);
        try {
            const res = await window.api.loginGoogle();
            if (res.success) {
                setUserEmail(res.email);
                onShowSnackbar?.('Login successful', 'success');
            } else {
                console.error('Login failed:', res.error);
                onShowSnackbar?.(res.error || 'Login failed', 'error');
            }
        } catch (e: any) {
            console.error(e);
            onShowSnackbar?.(`Login error: ${e.message}`, 'error');
        } finally {
            setLoadingAuth(false);
        }
    };

    const handleLogout = async () => {
        setLoadingAuth(true);
        try {
            await window.api.logoutGoogle();
            setUserEmail(null);
        } catch (e) {
            console.error(e);
        } finally {
            setLoadingAuth(false);
        }
    };

    return (
        <Drawer
            variant="permanent"
            sx={{
                width: drawerWidth,
                flexShrink: 0,
                [`& .MuiDrawer-paper`]: {
                    width: drawerWidth,
                    boxSizing: 'border-box',
                    borderRight: 1,
                    borderColor: 'divider',
                },
            }}
        >
            {/* Header with Login State */}
            <Box
                sx={{
                    p: 2,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1.5,
                    minHeight: 100, // Increased height for auth area
                }}
            >
                <Box display="flex" alignItems="center" justifyContent="space-between">
                    <Typography
                        variant="subtitle1"
                        sx={{
                            fontWeight: 600,
                            color: 'text.secondary',
                            letterSpacing: '0.5px',
                        }}
                    >
                        MailHarmony
                    </Typography>
                    <Tooltip title={userEmail ? "同步郵件" : "請先登入"} arrow>
                        <span>
                            <IconButton
                                onClick={onSync}
                                size="medium"
                                disabled={syncing || !userEmail}
                                color="primary"
                                sx={{
                                    transition: 'all 0.3s ease',
                                    '&:hover': {
                                        transform: syncing ? 'none' : 'rotate(180deg)',
                                    },
                                }}
                            >
                                {syncing ? (
                                    <CircularProgress size={24} thickness={4} />
                                ) : (
                                    <SyncIcon />
                                )}
                            </IconButton>
                        </span>
                    </Tooltip>
                </Box>

                {/* Login/User Area */}
                <Box>
                    {loadingAuth ? (
                        <Button
                            fullWidth
                            variant="outlined"
                            disabled
                            startIcon={<CircularProgress size={16} />}
                        >
                            Loading...
                        </Button>
                    ) : userEmail ? (
                        <Box
                            sx={{
                                p: 1,
                                borderRadius: 1,
                                bgcolor: 'action.hover',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1
                            }}
                        >
                            <Avatar sx={{ width: 24, height: 24, fontSize: '0.75rem' }}>
                                {userEmail[0].toUpperCase()}
                            </Avatar>
                            <Typography variant="body2" noWrap sx={{ flex: 1, fontSize: '0.75rem', fontWeight: 500 }}>
                                {userEmail}
                            </Typography>
                            <Tooltip title="登出">
                                <IconButton size="small" onClick={handleLogout}>
                                    <LogoutIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        </Box>
                    ) : (
                        <Button
                            fullWidth
                            variant="contained"
                            color="primary"
                            startIcon={<GoogleIcon />}
                            onClick={handleLogin}
                            sx={{
                                textTransform: 'none',
                                fontWeight: 600,
                                boxShadow: 0
                            }}
                        >
                            Login with Google
                        </Button>
                    )}
                </Box>
            </Box>

            <Divider />

            {/* Category List */}
            <Box sx={{ overflow: 'auto', py: 1.5, flex: 1 }}>
                <List>
                    {categories.map((item) => (
                        <ListItem key={item.id} disablePadding>
                            <ListItemButton
                                selected={currentCategory === item.id}
                                onClick={() => onCategorySelect(item.id)}
                                sx={{
                                    mx: 1,
                                    my: 0.5,
                                    borderRadius: '12px',
                                }}
                            >
                                <ListItemIcon sx={{ minWidth: 40 }}>
                                    {React.cloneElement(item.icon, {
                                        color: currentCategory === item.id ? 'inherit' : item.color,
                                        sx: {
                                            transition: 'transform 0.2s ease',
                                            transform: currentCategory === item.id ? 'scale(1.1)' : 'scale(1)',
                                        }
                                    })}
                                </ListItemIcon>
                                <ListItemText
                                    primary={item.label}
                                    primaryTypographyProps={{
                                        fontWeight: currentCategory === item.id ? 600 : 400,
                                        fontSize: '0.875rem',
                                        letterSpacing: '0.01em',
                                    }}
                                />
                            </ListItemButton>
                        </ListItem>
                    ))}
                </List>
            </Box>

            <Divider sx={{ my: 1.5, mx: 2 }} />

            {/* Settings */}
            <Box sx={{ pb: 2 }}>
                <List>
                    <ListItem disablePadding>
                        <ListItemButton
                            onClick={() => onCategorySelect('settings')}
                            selected={currentCategory === 'settings'}
                            sx={{
                                mx: 1,
                                my: 0.5,
                                borderRadius: '12px',
                            }}
                        >
                            <ListItemIcon sx={{ minWidth: 40 }}>
                                <SettingsIcon
                                    color={currentCategory === 'settings' ? 'inherit' : 'action'}
                                    sx={{
                                        transition: 'transform 0.3s ease',
                                        '&:hover': {
                                            transform: 'rotate(90deg)',
                                        },
                                    }}
                                />
                            </ListItemIcon>
                            <ListItemText
                                primary="Settings"
                                primaryTypographyProps={{
                                    fontWeight: currentCategory === 'settings' ? 600 : 400,
                                    fontSize: '0.875rem',
                                    letterSpacing: '0.01em',
                                }}
                            />
                        </ListItemButton>
                    </ListItem>
                </List>
            </Box>
        </Drawer>
    );
};
