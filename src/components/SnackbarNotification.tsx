import React from 'react';
import { Snackbar, Alert, AlertColor } from '@mui/material';

export interface SnackbarMessage {
    message: string;
    severity: AlertColor;
    key: number;
}

interface SnackbarNotificationProps {
    snackbar: SnackbarMessage | null;
    onClose: () => void;
}

export const SnackbarNotification: React.FC<SnackbarNotificationProps> = ({ snackbar, onClose }) => {
    return (
        <Snackbar
            open={!!snackbar}
            autoHideDuration={snackbar?.severity === 'error' ? 6000 : 4000}
            onClose={onClose}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
            {snackbar ? (
                <Alert
                    onClose={onClose}
                    severity={snackbar.severity}
                    variant="filled"
                    sx={{ width: '100%' }}
                >
                    {snackbar.message}
                </Alert>
            ) : undefined}
        </Snackbar>
    );
};
