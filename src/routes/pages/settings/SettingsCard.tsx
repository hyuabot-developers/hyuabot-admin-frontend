import { Box, Paper, Typography } from '@mui/material'
import type { ReactNode } from 'react'

export function SettingsCard({ icon, title, children }: { icon?: ReactNode, title: string, children: ReactNode }) {
    return (
        <Paper variant='outlined' component='section' sx={{ mb: 2.5, borderRadius: 3, overflow: 'hidden' }}>
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.25,
                    px: { xs: 2, sm: 3 },
                    py: 1.75,
                    borderBottom: 1,
                    borderColor: 'divider',
                    bgcolor: 'action.hover',
                }}>
                {icon && (
                    <Box aria-hidden sx={{ display: 'grid', placeItems: 'center', color: 'primary.main', '& svg': { fontSize: 22 } }}>
                        {icon}
                    </Box>
                )}
                <Typography variant='subtitle1' component='h2'>{title}</Typography>
            </Box>
            <Box sx={{ p: { xs: 2, sm: 3 } }}>
                {children}
            </Box>
        </Paper>
    )
}
