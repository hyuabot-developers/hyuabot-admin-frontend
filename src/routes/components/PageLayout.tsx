import { Box, Typography } from '@mui/material'
import type { ReactNode } from 'react'

type PageLayoutProps = {
    title: string,
    description?: string,
    icon?: ReactNode,
    actions?: ReactNode,
    maxWidth?: number,
    children: ReactNode,
}

export function PageLayout({
    title,
    description,
    icon,
    actions,
    maxWidth = 1180,
    children,
}: PageLayoutProps) {
    return (
        <Box
            component='section'
            sx={{
                px: { xs: 2, sm: 3, lg: 4 },
                pt: { xs: 2.5, sm: 3, lg: 4 },
                pb: { xs: 4, sm: 5 },
                width: '100%',
                maxWidth,
                mx: 'auto',
                boxSizing: 'border-box',
                minWidth: 0,
            }}>
            <Box
                component='header'
                sx={{
                    display: 'flex',
                    alignItems: { xs: 'stretch', sm: 'flex-start' },
                    gap: 2,
                    mb: { xs: 2.5, sm: 3 },
                    flexDirection: { xs: 'column', sm: 'row' },
                }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: { xs: 1.5, sm: 2 }, flex: 1, minWidth: 0 }}>
                    {icon && (
                        <Box
                            aria-hidden
                            sx={{
                                display: 'grid',
                                placeItems: 'center',
                                flexShrink: 0,
                                width: { xs: 44, sm: 52 },
                                height: { xs: 44, sm: 52 },
                                borderRadius: 3,
                                bgcolor: 'primary.main',
                                color: 'primary.contrastText',
                                boxShadow: '0 6px 16px -8px rgba(14, 74, 132, 0.6)',
                                '& svg': { fontSize: { xs: 24, sm: 28 } },
                            }}>
                            {icon}
                        </Box>
                    )}
                    <Box sx={{ minWidth: 0 }}>
                        <Typography variant='h4' component='h1'>
                            {title}
                        </Typography>
                        {description && (
                            <Typography
                                variant='body2'
                                sx={{
                                    color: 'text.secondary',
                                    mt: 0.75,
                                    maxWidth: 720,
                                    lineHeight: 1.6,
                                }}>
                                {description}
                            </Typography>
                        )}
                    </Box>
                </Box>
                {actions && (
                    <Box
                        sx={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 1,
                            flexShrink: 0,
                            '& > *': { flex: { xs: '1 1 auto', sm: '0 0 auto' } },
                        }}>
                        {actions}
                    </Box>
                )}
            </Box>
            {children}
        </Box>
    )
}
