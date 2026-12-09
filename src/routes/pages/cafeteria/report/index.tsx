import CampaignRoundedIcon from '@mui/icons-material/CampaignRounded'
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded'
import {
    Alert,
    Box,
    Button,
    Chip,
    Divider,
    FormControlLabel,
    Paper,
    Skeleton,
    Stack,
    Switch,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Tooltip,
    Typography,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useEffect, useMemo, useRef, useState } from 'react'

import {
    CafeteriaReportKind,
    CafeteriaReportKindState,
    CafeteriaReportMenu,
    CafeteriaReportsResponse,
    CafeteriaReportStatus,
    getCafeteriaReports,
    setCafeteriaReportStatus,
} from '../../../../service/network/cafeteria.ts'
import { reportError } from '../../../../utility/reportError.ts'
import { AppSnackbar } from '../../../components/AppSnackbar.tsx'
import { PageLayout } from '../../../components/PageLayout.tsx'

const POLL_INTERVAL_MS = 30_000

const KIND_LABELS: Record<CafeteriaReportKind, string> = {
    sold_out: '품절',
    changed: '메뉴 변경',
}

const timeFormatter = new Intl.DateTimeFormat('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
})

const menuKey = (menu: CafeteriaReportMenu) => `${menu.cafeteriaId}\n${menu.type}\n${menu.food}`

const kindState = (menu: CafeteriaReportMenu, kind: CafeteriaReportKind) =>
    kind === 'sold_out' ? menu.soldOut : menu.changed

const hasActivity = (menu: CafeteriaReportMenu) =>
    [menu.soldOut, menu.changed].some((state) => state.count > 0 || state.status !== 'none')

function StateChip({ state, threshold }: { state: CafeteriaReportKindState, threshold: number }) {
    if (state.status === 'hidden') {
        return <Chip size="small" color="default" label={`숨김 · ${state.count}명`} />
    }
    if (state.status === 'confirmed') {
        return <Chip size="small" color="primary" label={state.count > 0 ? `확인 · ${state.count}명` : '관리자 등록'} />
    }
    if (state.count === 0) {
        return <Typography variant="body2" sx={{ color: 'text.disabled' }}>없음</Typography>
    }
    return state.visible
        ? <Chip size="small" color="warning" label={`공개 · ${state.count}명`} />
        : <Chip size="small" variant="outlined" label={`대기 · ${state.count}/${threshold}명`} />
}

function KindCell({
    menu,
    kind,
    threshold,
    busy,
    onChange,
}: {
    menu: CafeteriaReportMenu
    kind: CafeteriaReportKind
    threshold: number
    busy: boolean
    onChange: (menu: CafeteriaReportMenu, kind: CafeteriaReportKind, status: CafeteriaReportStatus) => void
}) {
    const state = kindState(menu, kind)
    const moderated = state.updatedBy && state.updatedAt
        ? `${state.updatedBy} · ${timeFormatter.format(new Date(state.updatedAt))}`
        : undefined
    return (
        <Stack spacing={0.75} sx={{ alignItems: 'flex-start' }}>
            <Tooltip title={moderated ?? ''} disableHoverListener={!moderated}>
                <Box><StateChip state={state} threshold={threshold} /></Box>
            </Tooltip>
            <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
                <Button
                    size="small"
                    variant="outlined"
                    disabled={busy || state.status === 'confirmed'}
                    onClick={() => onChange(menu, kind, 'confirmed')}
                >
                    {state.count > 0 ? '확인' : '등록'}
                </Button>
                <Button
                    size="small"
                    variant="outlined"
                    color="error"
                    disabled={busy || state.status === 'hidden' || state.count === 0}
                    onClick={() => onChange(menu, kind, 'hidden')}
                >
                    숨김
                </Button>
                <Button
                    size="small"
                    disabled={busy || state.status === 'none'}
                    onClick={() => onChange(menu, kind, 'none')}
                >
                    초기화
                </Button>
            </Stack>
        </Stack>
    )
}

export default function CafeteriaReportPage() {
    const [data, setData] = useState<CafeteriaReportsResponse | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    const [onlyReported, setOnlyReported] = useState(false)
    const [busyKey, setBusyKey] = useState<string | null>(null)
    const mountedRef = useRef(true)
    const theme = useTheme()
    const isCompact = useMediaQuery(theme.breakpoints.down('md'))

    const load = async () => {
        try {
            const response = await getCafeteriaReports()
            if (mountedRef.current) {
                setData(response.data)
                setError('')
            }
        } catch (e) {
            reportError(e)
            if (mountedRef.current) setError('제보 목록을 불러오지 못했습니다.')
        } finally {
            if (mountedRef.current) setLoading(false)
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

    const changeStatus = async (menu: CafeteriaReportMenu, kind: CafeteriaReportKind, status: CafeteriaReportStatus) => {
        const key = menuKey(menu)
        setBusyKey(key)
        try {
            await setCafeteriaReportStatus({ cafeteriaId: menu.cafeteriaId, type: menu.type, food: menu.food, kind, status })
            const action = status === 'confirmed' ? '공개했습니다' : status === 'hidden' ? '숨겼습니다' : '초기화했습니다'
            setNotice(`${KIND_LABELS[kind]} 제보를 ${action}.`)
            await load()
        } catch (e) {
            reportError(e)
            setError('상태를 바꾸지 못했습니다. 메뉴가 갱신되었다면 새로고침해 주세요.')
        } finally {
            if (mountedRef.current) setBusyKey(null)
        }
    }

    const groups = useMemo(() => {
        const menus = (data?.menus ?? []).filter((menu) => !onlyReported || hasActivity(menu))
        const byCafeteria = new Map<number, { name: string, menus: CafeteriaReportMenu[] }>()
        menus.forEach((menu) => {
            const group = byCafeteria.get(menu.cafeteriaId) ?? { name: menu.cafeteriaName, menus: [] }
            group.menus.push(menu)
            byCafeteria.set(menu.cafeteriaId, group)
        })
        return Array.from(byCafeteria.entries()).sort(([a], [b]) => a - b)
    }, [data, onlyReported])

    const pendingCount = (data?.menus ?? []).reduce(
        (sum, menu) => sum + [menu.soldOut, menu.changed].filter((s) => s.count > 0 && s.status === 'none').length,
        0,
    )
    const threshold = data?.visibleThreshold ?? 2

    return (
        <PageLayout
            title="학식 제보 관리"
            description={`오늘 메뉴에 들어온 품절·메뉴 변경 제보입니다. 서로 다른 ${threshold}명 이상이 제보하면 앱에 자동 공개되고, 확인하면 바로 공개, 숨기면 비공개됩니다. 제보는 다음 날 새벽에 사라지고, 메뉴가 갱신되어 바뀌면 이전 메뉴의 제보도 함께 사라집니다.`}
            icon={<CampaignRoundedIcon />}
            actions={
                <Button variant="outlined" startIcon={<RefreshRoundedIcon />} onClick={() => load()}>
                    새로고침
                </Button>
            }
        >
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2, alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
                <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                    {data && <Chip label={data.date} />}
                    {data && <Chip color={pendingCount > 0 ? 'warning' : 'default'} label={`검토 전 ${pendingCount}건`} />}
                    {data && (
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                            마지막 갱신 {timeFormatter.format(new Date(data.updatedAt))}
                        </Typography>
                    )}
                </Stack>
                <FormControlLabel
                    control={<Switch checked={onlyReported} onChange={(e) => setOnlyReported(e.target.checked)} />}
                    label="제보·처리된 메뉴만"
                />
            </Stack>

            {error && <Alert severity="warning" sx={{ mb: 2 }}>{error}</Alert>}

            {loading && !data && <Skeleton variant="rounded" height={240} />}

            {data && groups.length === 0 && (
                <Paper variant="outlined" sx={{ p: { xs: 3, sm: 4 }, textAlign: 'center', borderRadius: 3 }}>
                    <Typography sx={{ color: 'text.secondary' }}>
                        {onlyReported ? '오늘 들어온 제보가 없습니다.' : '오늘 등록된 메뉴가 없습니다.'}
                    </Typography>
                </Paper>
            )}

            <Stack spacing={2}>
                {groups.map(([cafeteriaId, group]) => (
                    <Paper key={cafeteriaId} variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
                        <Stack
                            direction="row"
                            spacing={1}
                            sx={{ alignItems: 'center', px: 2, py: 1.5, bgcolor: 'action.hover', borderBottom: 1, borderColor: 'divider' }}>
                            <Typography variant="h6" component="h2" sx={{ flex: 1, minWidth: 0 }}>{group.name}</Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>메뉴 {group.menus.length}개</Typography>
                        </Stack>
                        {isCompact ? (
                            <Box>
                                {group.menus.map((menu, index) => {
                                    const key = menuKey(menu)
                                    return (
                                        <Box key={key}>
                                            {index > 0 && <Divider />}
                                            <Box sx={{ p: 2 }}>
                                                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
                                                    <Chip size="small" variant="outlined" label={menu.type} />
                                                    <Typography sx={{ fontWeight: 700, wordBreak: 'keep-all', minWidth: 0 }}>{menu.food}</Typography>
                                                </Stack>
                                                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
                                                    {(['sold_out', 'changed'] as const).map((kind) => (
                                                        <Box key={kind}>
                                                            <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', mb: 0.5 }}>
                                                                {KIND_LABELS[kind]}
                                                            </Typography>
                                                            <KindCell
                                                                menu={menu}
                                                                kind={kind}
                                                                threshold={threshold}
                                                                busy={busyKey === key}
                                                                onChange={changeStatus}
                                                            />
                                                        </Box>
                                                    ))}
                                                </Box>
                                            </Box>
                                        </Box>
                                    )
                                })}
                            </Box>
                        ) : (
                            <TableContainer>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell sx={{ width: 80 }}>끼니</TableCell>
                                            <TableCell>메뉴</TableCell>
                                            <TableCell sx={{ width: 260 }}>{KIND_LABELS.sold_out}</TableCell>
                                            <TableCell sx={{ width: 260 }}>{KIND_LABELS.changed}</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {group.menus.map((menu) => {
                                            const key = menuKey(menu)
                                            return (
                                                <TableRow key={key} hover>
                                                    <TableCell>{menu.type}</TableCell>
                                                    <TableCell sx={{ wordBreak: 'keep-all' }}>{menu.food}</TableCell>
                                                    {(['sold_out', 'changed'] as const).map((kind) => (
                                                        <TableCell key={kind}>
                                                            <KindCell
                                                                menu={menu}
                                                                kind={kind}
                                                                threshold={threshold}
                                                                busy={busyKey === key}
                                                                onChange={changeStatus}
                                                            />
                                                        </TableCell>
                                                    ))}
                                                </TableRow>
                                            )
                                        })}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        )}
                    </Paper>
                ))}
            </Stack>

            <AppSnackbar message={notice} onClose={() => setNotice('')} />
        </PageLayout>
    )
}
