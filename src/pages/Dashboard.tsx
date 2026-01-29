import React, { useEffect, useState } from 'react';
import {
    Box, Typography, List, ListItem, ListItemText, ListItemButton,
    Paper, CircularProgress, Divider, Chip, Button, Stack, Card, CardContent,
    Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions,
    Snackbar, Alert
} from '@mui/material';
import {
    Email as EmailIcon,
    Refresh as RefreshIcon,
    Google as GoogleIcon,
    Event as EventIcon
} from '@mui/icons-material';

interface Email {
    id: string;
    subject: string;
    sender: string;
    body_summary: string;
    received_at: number;
    category: string;
}

interface DashboardProps {
    category: string;
    refreshTrigger?: number;
    onShowSnackbar?: (message: string, severity: 'success' | 'error' | 'warning' | 'info') => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
    category,
    refreshTrigger = 0,
    onShowSnackbar
}) => {
    const [emails, setEmails] = useState<Email[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedEmailId, setSelectedEmailId] = useState<string | null>(null);
    const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
    const [checkingAuth, setCheckingAuth] = useState(true);

    // Event Confirmation State
    const [confirmEventOpen, setConfirmEventOpen] = useState(false);
    const [pendingEvent, setPendingEvent] = useState<any>(null);

    useEffect(() => {
        checkAuthAndLoad();

        // Listeners
        const removeSyncCompleteListener = window.api.onSyncComplete((data: any) => {
            onShowSnackbar?.(`Sync complete. ${data.newCount} new emails.`, 'success');
            loadEmails(); // Refresh list
        });

        const removeSyncErrorListener = window.api.onSyncError((msg: string) => {
            onShowSnackbar?.(`Sync failed: ${msg}`, 'error');
        });

        const removeConfirmEventListener = window.api.onConfirmEvent((event: any) => {
            setPendingEvent(event);
            setConfirmEventOpen(true);
        });

        return () => {
            removeSyncCompleteListener();
            removeSyncErrorListener();
            removeConfirmEventListener();
        };
    }, []);

    useEffect(() => {
        if (isAuthenticated) {
            loadEmails();
        }
    }, [category, refreshTrigger, isAuthenticated]);

    const checkAuthAndLoad = async () => {
        setCheckingAuth(true);
        try {
            const res = await window.api.getUser();
            setIsAuthenticated(res.isAuthenticated);
        } catch (e) {
            console.error(e);
        } finally {
            setCheckingAuth(false);
        }
    };

    const handleLogin = async () => {
        try {
            const res = await window.api.loginGoogle();
            if (res.success) {
                setIsAuthenticated(true);
                onShowSnackbar?.('Login successful', 'success');
            } else {
                onShowSnackbar?.(`Login failed: ${res.error}`, 'error');
            }
        } catch (e) {
            console.error(e);
        }
    };

    const loadEmails = async () => {
        setLoading(true);
        try {
            const data = await window.api.getEmails(category);
            setEmails(data);

            if (data.length > 0 && !selectedEmailId) {
                setSelectedEmailId(data[0].id);
            }
        } catch (e) {
            console.error('Failed to load emails:', e);
            // onShowSnackbar?.('Unable to load emails', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleConfirmEvent = async () => {
        if (!pendingEvent) return;
        setConfirmEventOpen(false);
        try {
            onShowSnackbar?.('Creating event...', 'info');
            const res = await window.api.confirmEvent(pendingEvent);
            if (res.success) {
                onShowSnackbar?.('Event created in Google Calendar!', 'success');
            } else {
                onShowSnackbar?.(`Failed to create event: ${res.error}`, 'error');
            }
        } catch (e) {
            onShowSnackbar?.('Error creating event', 'error');
        } finally {
            setPendingEvent(null);
        }
    };

    const selectedEmail = emails.find(e => e.id === selectedEmailId);

    const getCategoryColor = (cat: string): any => {
        const colorMap: Record<string, any> = {
            urgent: 'error',
            work: 'primary',
            shopping: 'secondary',
            social: 'success',
        };
        return colorMap[cat] || 'default';
    };

    if (checkingAuth) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" height="100%">
                <CircularProgress />
            </Box>
        );
    }

    if (!isAuthenticated) {
        return (
            <Box
                display="flex"
                flexDirection="column"
                justifyContent="center"
                alignItems="center"
                height="100%"
                p={3}
                sx={{
                    background: 'linear-gradient(145deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.01) 100%)'
                }}
            >
                <Card sx={{ maxWidth: 450, textAlign: 'center', borderRadius: 4, p: 2 }}>
                    <CardContent>
                        <GoogleIcon sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
                        <Typography variant="h5" gutterBottom fontWeight="600">
                            Welcome to MailHarmony
                        </Typography>
                        <Typography variant="body1" color="text.secondary" paragraph>
                            Please login with your Google account to start syncing your emails, generating summaries, and managing your calendar events.
                        </Typography>
                        <Button
                            variant="contained"
                            size="large"
                            startIcon={<GoogleIcon />}
                            onClick={handleLogin}
                            sx={{ mt: 2, borderRadius: 2, px: 4 }}
                        >
                            Sign in with Google
                        </Button>
                    </CardContent>
                </Card>
            </Box>
        );
    }

    return (
        <Box sx={{ display: 'flex', flexGrow: 1, height: '100%', overflow: 'hidden' }}>
            {/* Email List */}
            <Paper
                elevation={0}
                sx={{
                    width: '40%',
                    minWidth: 320,
                    borderRight: 1,
                    borderColor: 'divider',
                    overflow: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    bgcolor: 'background.paper',
                }}
            >
                <Box p={3} pb={2}>
                    <Typography
                        variant="h6"
                        sx={{
                            textTransform: 'capitalize',
                            fontWeight: 600,
                            mb: 0.5,
                        }}
                    >
                        {category === 'all' ? 'Inbox' : category}
                    </Typography>
                    <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ fontWeight: 500 }}
                    >
                        {emails.length} {emails.length === 1 ? 'email' : 'emails'}
                    </Typography>
                </Box>

                {loading ? (
                    <Box
                        display="flex"
                        justifyContent="center"
                        alignItems="center"
                        flexGrow={1}
                        py={6}
                    >
                        <CircularProgress size={40} thickness={4} />
                    </Box>
                ) : emails.length === 0 ? (
                    <Box
                        display="flex"
                        flexDirection="column"
                        justifyContent="center"
                        alignItems="center"
                        flexGrow={1}
                        p={4}
                        textAlign="center"
                    >
                        <EmailIcon
                            sx={{
                                fontSize: 64,
                                color: 'text.disabled',
                                mb: 2.5,
                                opacity: 0.5,
                            }}
                        />
                        <Typography
                            variant="h6"
                            color="text.primary"
                            gutterBottom
                            sx={{ fontWeight: 500 }}
                        >
                            No emails found
                        </Typography>
                        <Typography
                            variant="body2"
                            color="text.secondary"
                            paragraph
                            sx={{ mb: 3 }}
                        >
                            Sync to get started
                        </Typography>
                        <Button
                            variant="outlined"
                            startIcon={<RefreshIcon />}
                            onClick={loadEmails}
                            size="small"
                            sx={{ borderRadius: 2 }}
                        >
                            Refresh
                        </Button>
                    </Box>
                ) : (
                    <List sx={{ pt: 0, px: 2, pb: 2 }}>
                        {emails.map((email) => (
                            <ListItem key={email.id} disablePadding sx={{ mb: 1 }}>
                                <ListItemButton
                                    selected={selectedEmailId === email.id}
                                    onClick={() => setSelectedEmailId(email.id)}
                                    alignItems="flex-start"
                                    sx={{
                                        px: 2,
                                        py: 2,
                                        borderRadius: '12px',
                                        border: selectedEmailId === email.id ? 1 : 0,
                                        borderColor: 'divider',
                                    }}
                                >
                                    <ListItemText
                                        primary={
                                            <Typography
                                                variant="body1"
                                                sx={{
                                                    fontWeight: 500,
                                                    mb: 0.5,
                                                    lineHeight: 1.4,
                                                }}
                                            >
                                                {email.subject}
                                            </Typography>
                                        }
                                        secondary={
                                            <Stack spacing={0.5} sx={{ mt: 0.5 }}>
                                                <Typography
                                                    component="span"
                                                    variant="body2"
                                                    color="text.secondary"
                                                    sx={{ fontWeight: 500 }}
                                                >
                                                    {email.sender.replace(/<.*>/, '').trim()}
                                                </Typography>
                                                <Typography
                                                    component="span"
                                                    variant="body2"
                                                    color="text.disabled"
                                                    sx={{ fontSize: '0.75rem' }}
                                                >
                                                    {new Date(email.received_at).toLocaleDateString('zh-TW', {
                                                        month: 'short',
                                                        day: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                    })}
                                                </Typography>
                                            </Stack>
                                        }
                                    />
                                </ListItemButton>
                            </ListItem>
                        ))}
                    </List>
                )}
            </Paper>

            {/* Detail View */}
            <Box sx={{ flexGrow: 1, p: 4, overflow: 'auto', bgcolor: 'background.default' }}>
                {selectedEmail ? (
                    <Card
                        elevation={0}
                        sx={{
                            borderRadius: '16px',
                            border: 1,
                            borderColor: 'divider',
                            bgcolor: 'background.paper',
                        }}
                    >
                        <CardContent sx={{ p: 4 }}>
                            <Stack direction="row" spacing={1} alignItems="center" mb={3}>
                                <Chip
                                    label={selectedEmail.category}
                                    size="small"
                                    color={getCategoryColor(selectedEmail.category)}
                                    variant="outlined"
                                    sx={{
                                        fontWeight: 500,
                                        borderRadius: '8px',
                                    }}
                                />
                            </Stack>

                            <Typography
                                variant="h5"
                                gutterBottom
                                sx={{
                                    fontWeight: 600,
                                    mb: 2,
                                    lineHeight: 1.3,
                                }}
                            >
                                {selectedEmail.subject}
                            </Typography>

                            <Typography
                                variant="subtitle1"
                                color="text.secondary"
                                sx={{ mb: 3, fontWeight: 500 }}
                            >
                                {selectedEmail.sender}
                            </Typography>

                            <Divider sx={{ my: 3 }} />

                            <Typography
                                variant="h6"
                                gutterBottom
                                sx={{ fontWeight: 600, mb: 2.5, fontSize: '1.125rem' }}
                            >
                                Summary
                            </Typography>

                            <Typography
                                variant="body1"
                                paragraph
                                sx={{
                                    whiteSpace: 'pre-wrap',
                                    lineHeight: 1.7,
                                    color: 'text.primary',
                                }}
                            >
                                {selectedEmail.body_summary || 'No summary available'}
                            </Typography>
                        </CardContent>
                    </Card>
                ) : (
                    <Box
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                        height="100%"
                    >
                        <Typography
                            variant="body1"
                            color="text.secondary"
                            sx={{ fontWeight: 500 }}
                        >
                            Select an email to view details
                        </Typography>
                    </Box>
                )}
            </Box>

            {/* Confirm Event Dialog */}
            <Dialog
                open={confirmEventOpen}
                onClose={() => setConfirmEventOpen(false)}
            >
                <DialogTitle display="flex" alignItems="center" gap={1}>
                    <EventIcon color="primary" />
                    Create Calendar Event?
                </DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        MailHarmony found a potential event in email: <strong>{pendingEvent?.summary}</strong>.
                        <br />
                        <br />
                        <strong>Time:</strong> {pendingEvent?.start?.dateTime ? new Date(pendingEvent.start.dateTime).toLocaleString() : 'Unknown'}
                        <br />
                        Would you like to add this to your Google Calendar?
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setConfirmEventOpen(false)} color="inherit">
                        No
                    </Button>
                    <Button onClick={handleConfirmEvent} variant="contained" autoFocus>
                        Yes, Create Event
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};
