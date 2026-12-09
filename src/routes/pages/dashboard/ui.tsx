import { Box, Paper, Stack, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import type { Theme } from '@mui/material/styles'
import type { ReactNode } from 'react'

export type Tone = 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info'

/** Translucent tint of a palette colour that follows the active light/dark colour scheme. */
export const tint = (tone: Tone, opacity: number) => (theme: Theme) => {
    const channel = theme.vars?.palette[tone].mainChannel
    return channel ? `rgba(${channel} / ${opacity})` : alpha(theme.palette[tone].main, opacity)
}

type IconTileProps = {
    tone?: Tone | 'neutral',
    size?: number,
    children: ReactNode,
}

export function IconTile({ tone = 'primary', size = 40, children }: IconTileProps) {
    return (
        <Box
            aria-hidden
            sx={{
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
                width: size,
                height: size,
                borderRadius: 2.5,
                color: tone === 'neutral' ? 'text.secondary' : `${tone}.main`,
                bgcolor: tone === 'neutral' ? 'action.hover' : tint(tone, 0.12),
                '& svg': { fontSize: Math.round(size * 0.55) },
            }}
        >
            {children}
        </Box>
    )
}

type SectionHeaderProps = {
    id?: string,
    title: string,
    description?: ReactNode,
    icon?: ReactNode,
    tone?: Tone,
    action?: ReactNode,
}

export function SectionHeader({ id, title, description, icon, tone = 'primary', action }: SectionHeaderProps) {
    return (
        <Stack
            direction={{ xs: 'column', sm: 'row' }}
            sx={{
                alignItems: { xs: 'stretch', sm: 'center' },
                justifyContent: 'space-between',
                gap: 1.5,
            }}
        >
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
                {icon && <IconTile tone={tone}>{icon}</IconTile>}
                <Box sx={{ minWidth: 0 }}>
                    <Typography id={id} variant="h6" component="h2">
                        {title}
                    </Typography>
                    {description && (
                        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.25 }}>
                            {description}
                        </Typography>
                    )}
                </Box>
            </Stack>
            {action && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, flexShrink: 0 }}>
                    {action}
                </Box>
            )}
        </Stack>
    )
}

type StatTileProps = {
    label: string,
    value: ReactNode,
    tone?: Tone | 'neutral',
    icon?: ReactNode,
    compactValue?: boolean,
}

export function StatTile({ label, value, tone = 'neutral', icon, compactValue = false }: StatTileProps) {
    return (
        <Paper variant="outlined" sx={{ p: { xs: 1.75, sm: 2.25 }, minWidth: 0, height: '100%', boxSizing: 'border-box' }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5 }}>
                <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        {label}
                    </Typography>
                    <Typography
                        component="p"
                        sx={{
                            mt: 0.5,
                            fontWeight: 700,
                            lineHeight: 1.2,
                            letterSpacing: '-0.02em',
                            overflowWrap: 'anywhere',
                            fontSize: compactValue
                                ? { xs: '1rem', sm: '1.0625rem' }
                                : { xs: '1.5rem', sm: '1.875rem' },
                        }}
                    >
                        {value}
                    </Typography>
                </Box>
                {icon && <IconTile tone={tone} size={40}>{icon}</IconTile>}
            </Stack>
        </Paper>
    )
}
