import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import BoltRoundedIcon from '@mui/icons-material/BoltRounded'
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded'
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined'
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded'
import LaunchRoundedIcon from '@mui/icons-material/LaunchRounded'
import MonitorHeartOutlinedIcon from '@mui/icons-material/MonitorHeartOutlined'
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded'
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded'
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded'
import {
    Alert,
    Box,
    Button,
    Card,
    CardActionArea,
    CardContent,
    Chip,
    Paper,
    Skeleton,
    Stack,
    Typography,
} from '@mui/material'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { HolidayAuditPanel } from './dashboard/HolidayAuditPanel.tsx'
import { ShuttlePresencePanel } from './dashboard/ShuttlePresencePanel.tsx'
import { IconTile, SectionHeader, tint } from './dashboard/ui.tsx'
import { hasPermission } from '../../security/permissions.ts'
import {
    AdminOverview,
    AdminServiceStatus,
    AdminWeatherForecastStatus,
    getAdminOverview,
    getHolidayAudit,
    HolidayAudit,
} from '../../service/network/overview.ts'
import { useUserInfoStore } from '../../stores/auth.ts'
import { PageLayout } from '../components/PageLayout.tsx'
import { managementSections } from '../navigation.tsx'

const statusPresentation = {
    NORMAL: { label: '정상', color: 'success' as const, tone: 'success' as const, icon: <CheckCircleOutlineRoundedIcon /> },
    WARNING: { label: '확인 필요', color: 'warning' as const, tone: 'warning' as const, icon: <WarningAmberRoundedIcon /> },
    ERROR: { label: '오류', color: 'error' as const, tone: 'error' as const, icon: <ErrorOutlineRoundedIcon /> },
    UNKNOWN: { label: '확인 불가', color: 'default' as const, tone: 'neutral' as const, icon: <ScheduleRoundedIcon /> },
}

const dateTimeFormatter = new Intl.DateTimeFormat('ko-KR', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit',
})

const formatDateTime = (value: string | null) => {
    if (!value) return '기록 없음'
    const timestamp = Date.parse(value.replace(/\[[^\]]+]$/, ''))
    return Number.isFinite(timestamp) ? dateTimeFormatter.format(timestamp) : '시각 확인 불가'
}

const weatherSourceLabels: Record<string, string> = {
    JMA_MSM: 'JMA',
    ECMWF_IFS: 'ECMWF',
    GFS_GLOBAL: 'GFS',
}

const confidenceLabels: Record<string, string> = {
    HIGH: '높음',
    MEDIUM: '보통',
    LOW: '낮음',
}

function WeatherDiagnostics({ forecast }: { forecast: AdminWeatherForecastStatus }) {
    const availableSources = forecast.sources.filter((source) => source.status === 'AVAILABLE').length
    const agreement = forecast.agreeingModelCount > 0
        ? `강수 합의 ${forecast.agreeingModelCount}/${forecast.availableModelCount}`
        : '합의된 강수 없음'
    return (
        <Stack
            spacing={1}
            sx={{
                p: 1.5,
                borderRadius: 2,
                bgcolor: 'action.hover',
            }}
            aria-label="날씨 예보 모델 상태"
        >
            <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={0.5}
                sx={{ justifyContent: 'space-between' }}
            >
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                    모델 {availableSources}/{forecast.sources.length || forecast.availableModelCount} 정상
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {agreement}
                    {forecast.precipitationConfidence
                        ? ` · 신뢰도 ${confidenceLabels[forecast.precipitationConfidence] ?? forecast.precipitationConfidence}`
                        : ''}
                </Typography>
            </Stack>
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                {forecast.sources.map((source) => (
                    <Chip
                        key={source.source}
                        size="small"
                        variant="outlined"
                        color={source.status === 'AVAILABLE' ? 'success' : 'error'}
                        label={`${weatherSourceLabels[source.source] ?? source.source} ${source.status === 'AVAILABLE' ? '정상' : '실패'}`}
                    />
                ))}
            </Stack>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                실황 {formatDateTime(forecast.observedAt)} · 예보 {formatDateTime(forecast.generatedAt)}
            </Typography>
        </Stack>
    )
}

function ServiceCard({
    service,
    weatherForecast,
    onOpen,
}: {
    service: AdminServiceStatus
    weatherForecast?: AdminWeatherForecastStatus | null
    onOpen?: () => void
}) {
    const navigate = useNavigate()
    const presentation = statusPresentation[service.status]
    return (
        <Card
            variant="outlined"
            sx={{
                height: '100%',
                bgcolor: 'background.paper',
                position: 'relative',
                transition: 'border-color 120ms ease, box-shadow 120ms ease',
                '&:hover': { borderColor: 'primary.main' },
                '&::before': {
                    content: '""',
                    position: 'absolute',
                    insetInline: 0,
                    top: 0,
                    height: 3,
                    bgcolor: presentation.tone === 'neutral' ? 'divider' : `${presentation.tone}.main`,
                },
            }}
        >
            <CardActionArea onClick={onOpen ?? (() => navigate(service.managementPath))} sx={{ height: '100%', alignItems: 'stretch' }}>
                <CardContent sx={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 1.5, p: { xs: 2, sm: 2.5 } }}>
                    <Stack
                        direction="row"
                        spacing={1.5}
                        sx={{
                            alignItems: 'center',
                            justifyContent: 'space-between',
                        }}>
                        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
                            <IconTile tone={presentation.tone} size={36}>{presentation.icon}</IconTile>
                            <Typography variant="subtitle1" component="h3" sx={{ overflowWrap: 'anywhere' }}>
                                {service.title}
                            </Typography>
                        </Stack>
                        <Chip size="small" color={presentation.color} label={presentation.label} sx={{ flexShrink: 0 }} />
                    </Stack>
                    <Typography
                        variant="body2"
                        sx={{
                            color: 'text.secondary',
                            flex: 1,
                            lineHeight: 1.6,
                        }}>{service.message}</Typography>
                    {service.lastSuccessAt && (
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                            마지막 정상 갱신 {formatDateTime(service.lastSuccessAt)}
                        </Typography>
                    )}
                    {service.id === 'weather' && weatherForecast && (
                        <WeatherDiagnostics forecast={weatherForecast} />
                    )}
                    <Stack
                        direction="row"
                        spacing={0.5}
                        sx={{
                            justifyContent: 'flex-end',
                            alignItems: 'center',
                            color: 'primary.main',
                        }}>
                        <Typography variant="button" sx={{ fontSize: '0.8125rem' }}>
                            {service.id === 'holiday-configuration' ? '점검 항목 보기' : '관리 화면'}
                        </Typography>
                        <ArrowForwardRoundedIcon fontSize="small" />
                    </Stack>
                </CardContent>
            </CardActionArea>
        </Card>
    )
}

export default function Dashboard() {
    const permissions = useUserInfoStore((state) => state.permissions)
    const navigate = useNavigate()
    const [overview, setOverview] = useState<AdminOverview | null>(null)
    const [holidayAudit, setHolidayAudit] = useState<HolidayAudit | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [holidayAuditLoading, setHolidayAuditLoading] = useState(true)
    const [holidayAuditError, setHolidayAuditError] = useState('')
    const holidayAuditRef = useRef<HTMLDivElement>(null)
    const canManageShuttle = hasPermission(permissions, 'SHUTTLE')
    const isSuperAdmin = permissions.includes('SUPER_ADMIN')

    const load = async () => {
        setLoading(true)
        setHolidayAuditLoading(true)
        setError('')
        setHolidayAuditError('')
        const [overviewResult, auditResult] = await Promise.allSettled([
            getAdminOverview(),
            getHolidayAudit(),
        ])
        if (overviewResult.status === 'fulfilled') {
            setOverview(overviewResult.value.data)
        } else {
            setError(overviewResult.reason instanceof Error ? overviewResult.reason.message : String(overviewResult.reason))
        }
        if (auditResult.status === 'fulfilled') {
            setHolidayAudit(auditResult.value.data)
        } else {
            setHolidayAuditError('휴일 시간표 점검 결과를 불러오지 못했습니다.')
        }
        setLoading(false)
        setHolidayAuditLoading(false)
    }

    useEffect(() => { load() }, [])

    const refreshAfterHolidayDecision = async () => {
        const [overviewResult, auditResult] = await Promise.allSettled([
            getAdminOverview(),
            getHolidayAudit(),
        ])
        if (overviewResult.status === 'fulfilled') {
            setOverview(overviewResult.value.data)
        }
        if (auditResult.status === 'fulfilled') {
            setHolidayAudit(auditResult.value.data)
            setHolidayAuditError('')
        } else {
            setHolidayAuditError('저장은 완료됐지만 최신 점검 결과를 불러오지 못했습니다. 새로고침해 주세요.')
        }
    }

    const services = overview?.services ?? []
    const attentionCount = services.filter((service) => service.status !== 'NORMAL').length
    const normalCount = services.length - attentionCount
    const errorCount = services.filter((service) => service.status === 'ERROR').length
    const quickActions = useMemo(
        () => managementSections.filter((section) => hasPermission(permissions, section.permission)).slice(0, 6),
        [permissions],
    )
    const overviewUnavailable = !overview && Boolean(error)
    const bannerTone = errorCount > 0 ? 'error' : attentionCount > 0 || overviewUnavailable ? 'warning' : 'success'

    return (
        <PageLayout
            title="운영 요약"
            description="현재 서비스 상태와 자주 사용하는 관리 작업을 확인합니다."
            icon={<DashboardOutlinedIcon />}
            actions={(
                <>
                    {overview && (
                        <Button
                            variant="outlined"
                            startIcon={<LaunchRoundedIcon />}
                            href={overview.grafanaURL}
                            target="_blank"
                            rel="noreferrer"
                        >
                            Grafana
                        </Button>
                    )}
                    <Button
                        variant="contained"
                        startIcon={<RefreshRoundedIcon />}
                        onClick={load}
                        disabled={loading}
                        aria-label="운영 상태 새로고침"
                    >
                        새로고침
                    </Button>
                </>
            )}
        >
            <Stack spacing={{ xs: 2.5, sm: 3 }} sx={{ width: '100%' }}>
                {loading && !overview ? (
                    <Skeleton variant="rounded" height={132} />
                ) : (
                    <Paper
                        variant="outlined"
                        sx={{
                            p: { xs: 2, sm: 2.5, md: 3 },
                            borderColor: tint(bannerTone, 0.35),
                            bgcolor: tint(bannerTone, 0.06),
                        }}
                    >
                        <Stack
                            direction={{ xs: 'column', md: 'row' }}
                            sx={{ gap: { xs: 2, md: 3 }, alignItems: { xs: 'stretch', md: 'center' } }}
                        >
                            <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flex: 1, minWidth: 0 }}>
                                <IconTile tone={bannerTone} size={48}>
                                    {bannerTone === 'success' ? <CheckCircleOutlineRoundedIcon /> : bannerTone === 'error' ? <ErrorOutlineRoundedIcon /> : <WarningAmberRoundedIcon />}
                                </IconTile>
                                <Box sx={{ minWidth: 0 }}>
                                    <Typography variant="h5" component="h2" sx={{ fontSize: { xs: '1.125rem', sm: '1.375rem' } }}>
                                        {overviewUnavailable ? '운영 상태를 확인할 수 없습니다' : attentionCount > 0 ? `${attentionCount}개 항목을 확인해주세요` : '현재 운영 상태가 정상입니다'}
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                                        자동 수집 상태와 오늘 적용되는 셔틀 운행 정보를 한눈에 확인할 수 있습니다.
                                    </Typography>
                                </Box>
                            </Stack>
                            <Box
                                sx={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                                    gap: 1,
                                    flexShrink: 0,
                                    minWidth: { md: 320 },
                                }}
                            >
                                {[
                                    { label: '정상', value: normalCount, tone: 'success' as const },
                                    { label: '확인 필요', value: attentionCount - errorCount, tone: 'warning' as const },
                                    { label: '오류', value: errorCount, tone: 'error' as const },
                                ].map(({ label, value, tone }) => (
                                    <Box
                                        key={label}
                                        sx={{
                                            px: 1.5,
                                            py: 1.25,
                                            borderRadius: 2,
                                            bgcolor: 'background.paper',
                                            border: 1,
                                            borderColor: 'divider',
                                            textAlign: 'center',
                                        }}
                                    >
                                        <Typography
                                            sx={{
                                                fontSize: { xs: '1.375rem', sm: '1.625rem' },
                                                fontWeight: 700,
                                                lineHeight: 1.1,
                                                color: value > 0 ? `${tone}.main` : 'text.secondary',
                                            }}
                                        >
                                            {value}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                            {label}
                                        </Typography>
                                    </Box>
                                ))}
                            </Box>
                        </Stack>
                    </Paper>
                )}

                {error && <Alert severity="error">운영 상태를 불러오지 못했습니다: {error}</Alert>}
                {overview?.expiringInvitationCount !== null && Boolean(overview?.expiringInvitationCount) && (
                    <Alert severity="warning" action={<Button color="inherit" size="small" onClick={() => navigate('/admin/users')}>사용자 확인</Button>}>
                        24시간 안에 만료되는 관리자 초대가 {overview?.expiringInvitationCount}개 있습니다.
                    </Alert>
                )}

                {canManageShuttle && (
                    <Box ref={holidayAuditRef} sx={{ scrollMarginTop: { xs: 72, sm: 88 } }}>
                        <HolidayAuditPanel
                            audit={holidayAudit}
                            loading={holidayAuditLoading}
                            error={holidayAuditError}
                            onRetry={load}
                            onResolved={refreshAfterHolidayDecision}
                        />
                    </Box>
                )}

                {isSuperAdmin && <ShuttlePresencePanel />}

                <Box component="section" aria-labelledby="dashboard-services-title">
                    <Box sx={{ mb: 1.5 }}>
                        <SectionHeader
                            id="dashboard-services-title"
                            title="서비스 상태"
                            description="자동 수집 작업과 외부 연동 상태입니다. 카드를 눌러 관리 화면으로 이동합니다."
                            icon={<MonitorHeartOutlinedIcon />}
                        />
                    </Box>
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(4, minmax(0, 1fr))' }, gap: { xs: 1.5, sm: 2 } }}>
                        {loading
                            ? Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} variant="rounded" height={190} />)
                            : overview?.services.map((service) => (
                                <ServiceCard
                                    key={service.id}
                                    service={service}
                                    weatherForecast={overview.weatherForecast}
                                    onOpen={service.id === 'holiday-configuration' && canManageShuttle
                                        ? () => holidayAuditRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                                        : undefined}
                                />
                            ))}
                    </Box>
                    {!loading && overview?.services.length === 0 && (
                        <Alert severity="info">자동 상태를 제공하는 관리 영역이 없습니다. 아래 바로가기를 이용해주세요.</Alert>
                    )}
                </Box>

                {quickActions.length > 0 && (
                    <Box component="section" aria-labelledby="dashboard-quick-actions-title">
                        <Box sx={{ mb: 1.5 }}>
                            <SectionHeader
                                id="dashboard-quick-actions-title"
                                title="빠른 작업"
                                icon={<BoltRoundedIcon />}
                                tone="secondary"
                            />
                        </Box>
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))', lg: 'repeat(6, minmax(0, 1fr))' },
                                gap: 1,
                            }}>
                            {quickActions.map((section) => (
                                <Button
                                    key={section.path}
                                    variant="outlined"
                                    color="inherit"
                                    onClick={() => navigate(section.defaultPath)}
                                    sx={{
                                        flexDirection: 'column',
                                        gap: 0.75,
                                        py: 1.75,
                                        borderColor: 'divider',
                                        bgcolor: 'background.paper',
                                        '&:hover': { borderColor: 'primary.main', bgcolor: 'background.paper' },
                                    }}
                                >
                                    <IconTile size={36}><section.icon /></IconTile>
                                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{section.label} 관리</Typography>
                                </Button>
                            ))}
                        </Box>
                    </Box>
                )}

                {overview && (
                    <Typography
                        variant="caption"
                        sx={{
                            color: 'text.secondary',
                            textAlign: 'right',
                        }}>
                        마지막 확인 {formatDateTime(overview.checkedAt)}
                    </Typography>
                )}
            </Stack>
        </PageLayout>
    )
}
