import { createTheme, ThemeOptions } from '@mui/material/styles';

const getTheme = (mode: 'light' | 'dark') => {
    // Apple HIG + Material Design 3 inspired palettes
    const lightPalette = {
        mode: 'light' as const,
        primary: {
            main: '#6750A4',
            light: '#8576B8',
            dark: '#4A3A7C',
            contrastText: '#FFFFFF',
        },
        primaryContainer: {
            main: '#EADDFF',
            contrastText: '#21005E',
        },
        secondary: {
            main: '#625B71',
            light: '#847C95',
            dark: '#494156',
        },
        secondaryContainer: {
            main: '#E8DEF8',
            contrastText: '#1E192B',
        },
        error: {
            main: '#B3261E',
            light: '#F2B8B5',
            dark: '#8C1D18',
        },
        background: {
            default: '#FAFAFA',
            paper: '#FFFFFF',
        },
        surface: {
            main: '#FFFFFF',
            dim: '#F5F5F5',
        },
        text: {
            primary: '#1F1F1F',
            secondary: '#49454F',
            disabled: '#C4C4C4',
        },
        divider: 'rgba(0, 0, 0, 0.08)',
    };

    const darkPalette = {
        mode: 'dark' as const,
        primary: {
            main: '#D0BCFF',
            light: '#E0D4FF',
            dark: '#B09CDB',
            contrastText: '#381E72',
        },
        primaryContainer: {
            main: '#413C58',
            contrastText: '#EADDFF',
        },
        secondary: {
            main: '#CCC2DC',
            light: '#DCD4EC',
            dark: '#B0A8C0',
        },
        secondaryContainer: {
            main: '#413C58',
            contrastText: '#E8DEF8',
        },
        error: {
            main: '#F2B8B5',
            light: '#F9DEDC',
            dark: '#8C1D18',
        },
        background: {
            default: '#121212',
            paper: '#1E1E1E',
        },
        surface: {
            main: '#1E1E1E',
            dim: '#0F0F0F',
            variant: '#2C2C2E',
        },
        text: {
            primary: '#E0E0E0',
            secondary: '#CAC4D0',
            disabled: '#666666',
        },
        divider: 'rgba(255, 255, 255, 0.08)',
    };

    const palette = mode === 'light' ? lightPalette : darkPalette;

    const baseTheme: ThemeOptions = {
        palette: palette as any,
        typography: {
            fontFamily: [
                '-apple-system',
                'BlinkMacSystemFont',
                'SF Pro Display',
                'SF Pro Rounded',
                'system-ui',
                'Roboto',
                'Helvetica Neue',
                'sans-serif',
            ].join(','),
            fontSize: 14,
            fontWeightRegular: 400,
            fontWeightMedium: 500,
            fontWeightBold: 600,
            h4: {
                fontSize: '2rem',
                fontWeight: 600,
                letterSpacing: '-0.01em',
            },
            h5: {
                fontSize: '1.5rem',
                fontWeight: 600,
                letterSpacing: '-0.005em',
            },
            h6: {
                fontSize: '1.25rem',
                fontWeight: 600,
                letterSpacing: '0em',
            },
            subtitle1: {
                fontSize: '1rem',
                fontWeight: 500,
                letterSpacing: '0.01em',
            },
            body1: {
                fontSize: '0.875rem',
                lineHeight: 1.5,
                letterSpacing: '0.01em',
            },
            body2: {
                fontSize: '0.8125rem',
                lineHeight: 1.43,
                letterSpacing: '0.01em',
            },
            button: {
                textTransform: 'none',
                fontWeight: 500,
                letterSpacing: '0.02em',
            },
        },
        shape: {
            borderRadius: 12,
        },
        components: {
            MuiCssBaseline: {
                styleOverrides: {
                    body: {
                        scrollbarWidth: 'thin',
                        scrollbarColor: mode === 'light' ? '#E0E0E0 transparent' : '#333 transparent',
                    },
                },
            },
            MuiButton: {
                styleOverrides: {
                    root: {
                        borderRadius: 12,
                        padding: '10px 20px',
                        transition: 'all 0.2s ease-in-out',
                        '&:hover': {
                            transform: 'scale(1.02)',
                            opacity: 0.92,
                            boxShadow: mode === 'light'
                                ? '0 4px 12px rgba(103, 80, 164, 0.2)'
                                : '0 4px 12px rgba(208, 188, 255, 0.2)',
                        },
                        '&:active': {
                            transform: 'scale(0.98)',
                        },
                        '&:focus-visible': {
                            outline: `2px solid ${palette.primary.main}`,
                            outlineOffset: '2px',
                        },
                    },
                },
            },
            MuiIconButton: {
                styleOverrides: {
                    root: {
                        borderRadius: 8,
                        transition: 'all 0.15s ease-in-out',
                        '&:hover': {
                            transform: 'scale(1.05)',
                            backgroundColor: mode === 'light'
                                ? 'rgba(103, 80, 164, 0.08)'
                                : 'rgba(208, 188, 255, 0.08)',
                        },
                        '&:active': {
                            transform: 'scale(0.95)',
                        },
                    },
                },
            },
            MuiPaper: {
                styleOverrides: {
                    root: {
                        backgroundImage: 'none',
                        transition: 'box-shadow 0.2s ease-in-out, transform 0.2s ease-in-out',
                    },
                    rounded: {
                        borderRadius: 16,
                    },
                    elevation0: {
                        boxShadow: 'none',
                    },
                    elevation1: {
                        boxShadow: mode === 'light'
                            ? '0 1px 3px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.04)'
                            : '0 1px 3px rgba(0, 0, 0, 0.3), 0 1px 2px rgba(0, 0, 0, 0.2)',
                    },
                    elevation2: {
                        boxShadow: mode === 'light'
                            ? '0 4px 8px rgba(0, 0, 0, 0.08), 0 2px 4px rgba(0, 0, 0, 0.06)'
                            : '0 4px 8px rgba(0, 0, 0, 0.4), 0 2px 4px rgba(0, 0, 0, 0.3)',
                    },
                    elevation4: {
                        boxShadow: mode === 'light'
                            ? '0 8px 16px rgba(0, 0, 0, 0.1), 0 4px 8px rgba(0, 0, 0, 0.08)'
                            : '0 8px 16px rgba(0, 0, 0, 0.5), 0 4px 8px rgba(0, 0, 0, 0.4)',
                    },
                },
            },
            MuiCard: {
                styleOverrides: {
                    root: {
                        borderRadius: 16,
                        transition: 'all 0.2s ease-in-out',
                        '&:hover': {
                            transform: 'translateY(-2px)',
                            boxShadow: mode === 'light'
                                ? '0 8px 16px rgba(0, 0, 0, 0.1)'
                                : '0 8px 16px rgba(0, 0, 0, 0.5)',
                        },
                    },
                },
            },
            MuiListItemButton: {
                styleOverrides: {
                    root: {
                        borderRadius: 12,
                        margin: '2px 8px',
                        transition: 'all 0.15s ease-in-out',
                        '&.Mui-selected': {
                            backgroundColor: mode === 'light'
                                ? palette.primaryContainer.main
                                : palette.primaryContainer.main,
                            color: mode === 'light'
                                ? palette.primaryContainer.contrastText
                                : palette.primaryContainer.contrastText,
                            fontWeight: 500,
                            '&:hover': {
                                backgroundColor: mode === 'light'
                                    ? '#D7C7F5'
                                    : '#4A4460',
                            },
                        },
                        '&:hover': {
                            backgroundColor: mode === 'light'
                                ? 'rgba(103, 80, 164, 0.06)'
                                : 'rgba(208, 188, 255, 0.06)',
                            transform: 'translateX(4px)',
                        },
                        '&:active': {
                            transform: 'scale(0.98)',
                        },
                    },
                },
            },
            MuiChip: {
                styleOverrides: {
                    root: {
                        fontWeight: 500,
                        fontSize: '0.75rem',
                        borderRadius: 8,
                        transition: 'all 0.15s ease-in-out',
                    },
                    outlined: {
                        borderWidth: 1.5,
                    },
                },
            },
            MuiDrawer: {
                styleOverrides: {
                    paper: {
                        borderRight: `1px solid ${palette.divider}`,
                        backgroundColor: mode === 'light' ? '#FFFFFF' : '#1A1A1A',
                    },
                },
            },
            MuiDivider: {
                styleOverrides: {
                    root: {
                        borderColor: palette.divider,
                    },
                },
            },
            MuiTooltip: {
                styleOverrides: {
                    tooltip: {
                        borderRadius: 8,
                        fontSize: '0.75rem',
                        fontWeight: 500,
                    },
                },
            },
        },
    };

    return createTheme(baseTheme);
};

export default getTheme;
