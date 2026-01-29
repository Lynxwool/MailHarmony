import React from 'react';
import { Paper, Typography, Box, List, ListItem, ListItemText, Chip, Stack } from '@mui/material';
import { Event as EventIcon } from '@mui/icons-material';

export const CalendarPanel: React.FC = () => {
    // Placeholder events - will be populated from actual calendar data
    const upcomingEvents = [
        { id: 1, title: 'Meeting with Team', time: 'Today 2:00 PM', category: 'work' },
        { id: 2, title: 'Project Deadline', time: 'Tomorrow 5:00 PM', category: 'urgent' },
    ];

    return (
        <Paper
            elevation={0}
            sx={{
                width: 300,
                flexShrink: 0,
                borderLeft: 1,
                borderColor: 'divider',
                display: 'flex',
                flexDirection: 'column',
                bgcolor: 'background.paper',
                overflow: 'auto',
            }}
            square
        >
            <Box p={3} pb={2}>
                <Stack direction="row" spacing={1} alignItems="center" mb={1}>
                    <EventIcon color="primary" fontSize="small" />
                    <Typography
                        variant="h6"
                        sx={{
                            fontWeight: 600,
                            fontSize: '1.125rem',
                        }}
                    >
                        Calendar
                    </Typography>
                </Stack>
                <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ fontWeight: 500 }}
                >
                    Upcoming Events
                </Typography>
            </Box>

            <List dense sx={{ px: 2 }}>
                {upcomingEvents.map((event) => (
                    <ListItem
                        key={event.id}
                        sx={{
                            mb: 1,
                            p: 1.5,
                            border: 1,
                            borderColor: 'divider',
                            borderRadius: '12px',
                            transition: 'all 0.2s ease',
                            '&:hover': {
                                bgcolor: 'action.hover',
                                transform: 'translateX(4px)',
                            },
                        }}
                    >
                        <ListItemText
                            primary={
                                <Typography
                                    variant="body2"
                                    sx={{
                                        fontWeight: 500,
                                        mb: 0.5,
                                        lineHeight: 1.4,
                                    }}
                                >
                                    {event.title}
                                </Typography>
                            }
                            secondary={
                                <Stack spacing={0.5} sx={{ mt: 0.5 }}>
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                        sx={{ fontSize: '0.75rem' }}
                                    >
                                        {event.time}
                                    </Typography>
                                    <Chip
                                        label={event.category}
                                        size="small"
                                        color={event.category === 'urgent' ? 'error' : 'primary'}
                                        variant="outlined"
                                        sx={{
                                            height: 20,
                                            fontSize: '0.7rem',
                                            fontWeight: 500,
                                            borderRadius: '6px',
                                            alignSelf: 'flex-start',
                                        }}
                                    />
                                </Stack>
                            }
                        />
                    </ListItem>
                ))}
            </List>

            {upcomingEvents.length === 0 && (
                <Box
                    display="flex"
                    flexDirection="column"
                    alignItems="center"
                    justifyContent="center"
                    flexGrow={1}
                    p={3}
                    textAlign="center"
                >
                    <EventIcon
                        sx={{
                            fontSize: 48,
                            color: 'text.disabled',
                            mb: 1.5,
                            opacity: 0.5,
                        }}
                    />
                    <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ fontWeight: 500 }}
                    >
                        No upcoming events
                    </Typography>
                </Box>
            )}
        </Paper>
    );
};
