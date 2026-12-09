import { Box, CircularProgress, Typography } from '@mui/material'
import type { ReactNode } from 'react'

type PageStateProps = {
    loading?: boolean,
    label: string,
    icon?: ReactNode,
}

export function PageState({ loading = false, label, icon }: PageStateProps) {
    return (
        <Box
            role='status'
            aria-live='polite'
            sx={{
                display: 'flex',
                minHeight: 240,
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1.5,
                px: 2,
                textAlign: 'center',
                color: 'text.secondary',
            }}>
            {loading ? <CircularProgress size={32} aria-label={label} /> : icon && (
                <Box sx={{ display: 'grid', placeItems: 'center', width: 56, height: 56, borderRadius: '50%', bgcolor: 'action.hover', '& svg': { fontSize: 28 } }}>
                    {icon}
                </Box>
            )}
            <Typography variant='body2' sx={{ color: 'text.secondary' }}>{label}</Typography>
        </Box>
    )
}
