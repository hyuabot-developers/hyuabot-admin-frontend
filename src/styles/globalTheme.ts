import { alpha, createTheme } from '@mui/material'
import { koKR as materialKoKR } from '@mui/material/locale'
import { koKR as dataGridKoKR } from '@mui/x-data-grid/locales'
import type {} from '@mui/x-data-grid/themeAugmentation'

// Godo ships only 400 and 700, so the type scale sticks to those two weights.
export const globalTheme = createTheme({
    cssVariables: {
        colorSchemeSelector: 'data',
    },
    colorSchemes: {
        light: {
            palette: {
                primary: {
                    main: '#0e4a84',
                    light: '#3f73b4',
                    dark: '#002653',
                },
                secondary: {
                    main: '#f08100',
                },
                background: {
                    default: '#f3f5f9',
                    paper: '#ffffff',
                },
                text: {
                    primary: '#172033',
                    secondary: '#5d6678',
                },
                divider: '#e1e5ec',
                DataGrid: {
                    bg: '#ffffff',
                    headerBg: '#f7f9fc',
                    pinnedBg: '#ffffff',
                },
            },
        },
        dark: {
            palette: {
                primary: {
                    main: '#78b7f2',
                    light: '#a6d1ff',
                    dark: '#4b8bc6',
                    contrastText: '#071426',
                },
                secondary: {
                    main: '#ffb45e',
                    contrastText: '#291700',
                },
                background: {
                    default: '#0d1520',
                    paper: '#162130',
                },
                text: {
                    primary: '#f3f6fb',
                    secondary: '#b6c0cf',
                },
                divider: '#2c3a4d',
                DataGrid: {
                    bg: '#162130',
                    headerBg: '#1b2839',
                    pinnedBg: '#162130',
                },
            },
        },
    },
    typography: {
        fontFamily: 'Godo, Pretendard, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        h4: {
            fontSize: 'clamp(1.5rem, 2.6vw, 1.875rem)',
            fontWeight: 700,
            letterSpacing: '-0.02em',
            lineHeight: 1.25,
        },
        h5: {
            fontWeight: 700,
            letterSpacing: '-0.01em',
        },
        h6: {
            fontSize: '1.0625rem',
            fontWeight: 700,
            letterSpacing: '-0.01em',
        },
        subtitle1: {
            fontWeight: 700,
        },
        subtitle2: {
            fontWeight: 700,
        },
        button: {
            fontWeight: 700,
        },
        overline: {
            fontWeight: 700,
            letterSpacing: '0.08em',
        },
    },
    shape: {
        borderRadius: 12,
    },
    components: {
        MuiButton: {
            defaultProps: {
                disableElevation: true,
            },
            styleOverrides: {
                root: {
                    minHeight: 40,
                    textTransform: 'none',
                    fontWeight: 700,
                    borderRadius: 10,
                },
            },
        },
        MuiIconButton: {
            styleOverrides: {
                root: {
                    borderRadius: 10,
                },
            },
        },
        MuiCard: {
            defaultProps: {
                variant: 'outlined',
            },
            styleOverrides: {
                root: {
                    backgroundImage: 'none',
                },
            },
        },
        MuiPaper: {
            styleOverrides: {
                root: {
                    backgroundImage: 'none',
                },
                outlined: ({ theme }) => ({
                    borderColor: theme.vars.palette.divider,
                }),
            },
        },
        MuiAppBar: {
            defaultProps: {
                elevation: 0,
                color: 'inherit',
            },
            styleOverrides: {
                root: ({ theme }) => ({
                    backgroundColor: theme.vars.palette.background.paper,
                    color: theme.vars.palette.text.primary,
                    borderBottom: `1px solid ${theme.vars.palette.divider}`,
                }),
            },
        },
        MuiDrawer: {
            styleOverrides: {
                paper: ({ theme }) => ({
                    borderRightColor: theme.vars.palette.divider,
                    backgroundImage: 'none',
                }),
            },
        },
        MuiDialog: {
            styleOverrides: {
                paper: ({ theme }) => ({
                    backgroundImage: 'none',
                    [`${theme.breakpoints.down('sm')}`]: {
                        '&:not(.MuiDialog-paperFullScreen)': {
                            margin: 12,
                            width: 'calc(100% - 24px)',
                            maxWidth: 'calc(100% - 24px)',
                            maxHeight: 'calc(100% - 24px)',
                        },
                    },
                }),
            },
        },
        MuiDialogTitle: {
            styleOverrides: {
                root: {
                    fontWeight: 700,
                },
            },
        },
        MuiDialogActions: {
            styleOverrides: {
                root: {
                    padding: '12px 24px 20px',
                    flexWrap: 'wrap',
                    gap: 8,
                    '& > :not(style) ~ :not(style)': {
                        marginLeft: 0,
                    },
                },
            },
        },
        MuiListItemButton: {
            styleOverrides: {
                root: {
                    borderRadius: 10,
                },
            },
        },
        MuiTabs: {
            styleOverrides: {
                root: {
                    minHeight: 48,
                },
                indicator: {
                    height: 3,
                    borderRadius: '3px 3px 0 0',
                },
            },
        },
        MuiTab: {
            styleOverrides: {
                root: {
                    minHeight: 48,
                    textTransform: 'none',
                    fontWeight: 700,
                    paddingInline: 14,
                },
            },
        },
        MuiChip: {
            styleOverrides: {
                root: {
                    fontWeight: 700,
                },
            },
        },
        MuiAlert: {
            styleOverrides: {
                root: {
                    borderRadius: 10,
                },
            },
        },
        MuiTooltip: {
            defaultProps: {
                arrow: true,
            },
        },
        MuiOutlinedInput: {
            styleOverrides: {
                root: ({ theme }) => ({
                    borderRadius: 10,
                    '&:not(.Mui-disabled) .MuiOutlinedInput-notchedOutline': {
                        borderColor: '#7b8495',
                    },
                    '&:not(.Mui-disabled):hover .MuiOutlinedInput-notchedOutline': {
                        borderColor: '#5d6678',
                    },
                    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                        borderColor: '#0e4a84',
                    },
                    ...theme.applyStyles('dark', {
                        '&:not(.Mui-disabled) .MuiOutlinedInput-notchedOutline': {
                            borderColor: '#7f8da3',
                        },
                        '&:not(.Mui-disabled):hover .MuiOutlinedInput-notchedOutline': {
                            borderColor: '#b6c0cf',
                        },
                        '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                            borderColor: '#78b7f2',
                        },
                    }),
                }),
            },
        },
        MuiDataGrid: {
            styleOverrides: {
                root: ({ theme }) => ({
                    border: 'none',
                    borderRadius: 0,
                    '--DataGrid-rowBorderColor': theme.vars.palette.divider,
                    '& .MuiDataGrid-columnHeaderTitle': {
                        fontWeight: 700,
                        color: theme.vars.palette.text.secondary,
                    },
                    '& .MuiDataGrid-row:hover': {
                        backgroundColor: alpha('#0e4a84', 0.04),
                        ...theme.applyStyles('dark', {
                            backgroundColor: alpha('#78b7f2', 0.06),
                        }),
                    },
                    '& .MuiDataGrid-row--editing': {
                        boxShadow: 'none',
                        backgroundColor: alpha('#f08100', 0.06),
                        ...theme.applyStyles('dark', {
                            backgroundColor: alpha('#ffb45e', 0.08),
                        }),
                    },
                    '& .MuiDataGrid-row--editing .MuiDataGrid-cell': {
                        backgroundColor: 'transparent',
                    },
                    '& .MuiDataGrid-cell:focus, & .MuiDataGrid-cell:focus-within, & .MuiDataGrid-columnHeader:focus, & .MuiDataGrid-columnHeader:focus-within': {
                        outlineColor: theme.vars.palette.primary.main,
                        outlineWidth: 2,
                        outlineOffset: -2,
                    },
                    '& .MuiDataGrid-footerContainer': {
                        borderTopColor: theme.vars.palette.divider,
                    },
                }),
            },
        },
    },
}, dataGridKoKR, materialKoKR)
