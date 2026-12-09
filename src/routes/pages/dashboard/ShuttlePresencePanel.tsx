import DirectionsBusFilledRoundedIcon from '@mui/icons-material/DirectionsBusFilledRounded'
import { Alert, Box, Chip, Paper, Skeleton, Typography } from '@mui/material'
import { useEffect, useRef, useState } from 'react'

import { SectionHeader, tint } from './ui.tsx'
import { getShuttleStopPresence, ShuttlePresenceResponse } from '../../../service/network/shuttle.ts'

const POLL_INTERVAL_MS = 30_000

const STOP_LABELS: Record<string, string> = {
    dormitory_o: '기숙사',
    shuttlecock_o: '셔틀콕',
    station: '한대앞',
    terminal: '예술인',
    jungang_stn: '중앙역',
    shuttlecock_i: '셔틀콕 건너편',
}

const timeFormatter = new Intl.DateTimeFormat('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
})

const gridColumns = { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', md: 'repeat(6, 1fr)' }

export function ShuttlePresencePanel() {
    const [data, setData] = useState<ShuttlePresenceResponse | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const mountedRef = useRef(true)

    const load = async () => {
        try {
            const response = await getShuttleStopPresence()
            if (mountedRef.current) {
                setData(response.data)
                setError('')
            }
        } catch {
            if (mountedRef.current) {
                setError('실시간 시청자 수를 불러오지 못했습니다.')
            }
        } finally {
            if (mountedRef.current) {
                setLoading(false)
            }
        }
    }

    useEffect(() => {
        mountedRef.current = true
        load()
        const intervalId = setInterval(load, POLL_INTERVAL_MS)
        return () => {
            mountedRef.current = false
            clearInterval(intervalId)
        }
    }, [])

    const total = (data?.stops ?? []).reduce((sum, stop) => sum + stop.viewerCount, 0)

    return (
        <Paper variant="outlined" component="section" aria-labelledby="shuttle-presence-title" sx={{ overflow: 'hidden' }}>
            <Box sx={{ px: { xs: 2, sm: 2.5 }, py: 2, borderBottom: 1, borderColor: 'divider' }}>
                <SectionHeader
                    id="shuttle-presence-title"
                    title="셔틀 실시간 시청자"
                    description="정류장별로 셔틀 도착 정보를 보고 있는 사용자 수입니다. 30초마다 갱신됩니다."
                    icon={<DirectionsBusFilledRoundedIcon />}
                    action={data && <Chip color="primary" label={`총 ${total}명`} />}
                />
            </Box>

            <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
                {error && <Alert severity="warning" sx={{ mb: 2 }}>{error}</Alert>}

                <Box sx={{ display: 'grid', gridTemplateColumns: gridColumns, gap: { xs: 1, sm: 1.5 } }}>
                    {loading && !data
                        ? Array.from({ length: 6 }).map((_, index) => (
                            <Skeleton key={index} variant="rounded" height={76} />
                        ))
                        : Object.entries(STOP_LABELS).map(([stopId, label]) => {
                            const viewerCount = data?.stops.find((stop) => stop.stopId === stopId)?.viewerCount ?? 0
                            return (
                                <Box
                                    key={stopId}
                                    sx={{
                                        px: 1.5,
                                        py: 1.25,
                                        border: 1,
                                        borderColor: viewerCount > 0 ? tint('primary', 0.35) : 'divider',
                                        bgcolor: viewerCount > 0 ? tint('primary', 0.06) : 'transparent',
                                        borderRadius: 2,
                                        minWidth: 0,
                                    }}
                                >
                                    <Typography variant="caption" noWrap sx={{ color: 'text.secondary', display: 'block' }}>{label}</Typography>
                                    <Typography
                                        sx={{
                                            mt: 0.25,
                                            fontSize: { xs: '1.375rem', sm: '1.5rem' },
                                            fontWeight: 700,
                                            lineHeight: 1.2,
                                            color: viewerCount > 0 ? 'primary.main' : 'text.primary',
                                        }}
                                    >
                                        {viewerCount}
                                        <Typography component="span" variant="caption" sx={{ color: 'text.secondary', ml: 0.5 }}>명</Typography>
                                    </Typography>
                                </Box>
                            )
                        })}
                </Box>

                {data && (
                    <Typography
                        variant="caption"
                        sx={{ color: 'text.secondary', textAlign: 'right', display: 'block', mt: 1.5 }}
                    >
                        마지막 갱신 {timeFormatter.format(new Date(data.updatedAt))}
                    </Typography>
                )}
            </Box>
        </Paper>
    )
}
