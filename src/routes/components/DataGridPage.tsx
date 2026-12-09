import { Box } from '@mui/material'
import type { ReactNode } from 'react'

type DataGridPageProps = {
    children: ReactNode,
}

export function DataGridPage({ children }: DataGridPageProps) {
    return (
        <Box
            sx={{
                display: 'flex',
                flex: 1,
                flexDirection: 'column',
                minHeight: 0,
                width: '100%',
                minWidth: 0,
                boxSizing: 'border-box',
                p: { xs: 1, sm: 2, lg: 3 },
            }}>
            <Box
                sx={{
                    display: 'flex',
                    flex: 1,
                    flexDirection: 'column',
                    minHeight: 420,
                    minWidth: 0,
                    overflow: 'hidden',
                    bgcolor: 'background.paper',
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: { xs: '12px', sm: '16px' },
                    '& > :last-child': {
                        flex: 1,
                        minHeight: 0,
                    },
                }}>
                {children}
            </Box>
        </Box>
    )
}
