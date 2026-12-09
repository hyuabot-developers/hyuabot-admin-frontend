import {
    Alert,
    Autocomplete,
    Box,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Snackbar,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    TextField,
    Typography,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useEffect, useState } from 'react'
import * as XLSX from 'xlsx'

import { matchStationName, StationOption } from './stationNameMatcher.ts'
import {
    BulkSubwayTimetableCreateRequest,
} from '../../../../service/network/subway.ts'
import {
    applySubwayTimetableImport,
    previewSubwayTimetableImport,
    TimetableImportPreview,
    TimetableImportResult,
} from '../../../../service/network/timetableImport.ts'
import { TimetableImportPreviewPanel } from '../../../components/TimetableImportPreview.tsx'

const TIMETABLE_SHEET_TYPES = [
    {
        key: 'weekdaysUp',
        label: '평일 상행',
        defaultSheetName: '평일상행',
        fallbackSheetNames: [],
        weekday: 'weekdays',
        direction: 'up',
    },
    {
        key: 'weekdaysDown',
        label: '평일 하행',
        defaultSheetName: '평일하행',
        fallbackSheetNames: [],
        weekday: 'weekdays',
        direction: 'down',
    },
    {
        key: 'weekendsUp',
        label: '주말 상행',
        defaultSheetName: '주말상행',
        fallbackSheetNames: ['휴일상행'],
        weekday: 'weekends',
        direction: 'up',
    },
    {
        key: 'weekendsDown',
        label: '주말 하행',
        defaultSheetName: '주말하행',
        fallbackSheetNames: ['휴일하행'],
        weekday: 'weekends',
        direction: 'down',
    },
] as const

type TimetableSheetKey = typeof TIMETABLE_SHEET_TYPES[number]['key']

type SheetMappings = Record<TimetableSheetKey, string>

const getDefaultSheetMappings = (workbook: XLSX.WorkBook): SheetMappings => Object.fromEntries(
    TIMETABLE_SHEET_TYPES.map((sheetType) => {
        const fallbackSheetName = sheetType.fallbackSheetNames.find((sheetName) => workbook.Sheets[sheetName])
        const sheetName = workbook.Sheets[sheetType.defaultSheetName]
            ? sheetType.defaultSheetName
            : fallbackSheetName ?? sheetType.defaultSheetName

        return [sheetType.key, sheetName]
    })
) as SheetMappings

const normalizeStationName = (raw: string): string => raw.replace(/^\d+\s*/, '').trim()

// Row 2 of the timetable sheets holds the train numbers ("열차번호" label in column A),
// written with an operator prefix such as "S4002" or "K4302". Only the number is stored.
const TRAIN_NUMBER_ROW_INDEX = 2

const parseTrainNumber = (raw: string | number | undefined): string | undefined => {
    const digits = String(raw ?? '').trim().replace(/^[A-Za-z]+/, '')
    return /^\d{1,10}$/.test(digits) ? digits : undefined
}

const excelTimeToHHMMSS = (value: number): string => {
    const totalSeconds = Math.round(value * 24 * 3600)
    const h = Math.floor(totalSeconds / 3600)
    const m = Math.floor((totalSeconds % 3600) / 60)
    const s = totalSeconds % 60
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

type ParsedNames = {
    stationNames: string[]
    startNames: string[]
    terminalNames: string[]
}

type MappingKind = 'station' | 'start' | 'terminal'

// Why an automatic mapping needs a second look. Valid only while the mapping still points at `stationID`.
type MatchNote = { stationID: string, text: string }

const noteKey = (kind: MappingKind, name: string) => `${kind}|${name}`

type MappingSectionProps = {
    title: string
    kind: MappingKind
    names: string[]
    mappings: Record<string, string>
    stations: StationOption[]
    prefix: string
    notes: Record<string, MatchNote>
    onChange: (mappings: Record<string, string>) => void
}

const MappingSection = ({ title, kind, names, mappings, stations, prefix, notes, onChange }: MappingSectionProps) => {
    const filtered = prefix ? stations.filter((s) => s.id.startsWith(prefix)) : stations
    if (names.length === 0) return null
    return (
        <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 700 }}>{title}</Typography>
            <Box sx={{ overflowX: 'auto', border: 1, borderColor: 'divider', borderRadius: 2 }}>
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell sx={{ width: '40%' }}>파일 역명</TableCell>
                            <TableCell>DB 역 매핑</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {names.map((name) => {
                            const note = notes[noteKey(kind, name)]
                            const noteText = note && (note.stationID === '' || note.stationID === mappings[name]) ? note.text : null
                            return (
                                <TableRow key={name}>
                                    <TableCell>{name}</TableCell>
                                    <TableCell>
                                        <Autocomplete
                                            size="small"
                                            options={filtered}
                                            getOptionLabel={(s) => `${s.name} (${s.id})`}
                                            value={filtered.find((s) => s.id === mappings[name]) ?? null}
                                            onChange={(_, v) => onChange({ ...mappings, [name]: v?.id ?? '' })}
                                            renderInput={(params) => (
                                                <TextField
                                                    {...params}
                                                    size="small"
                                                    error={!mappings[name]}
                                                    placeholder="역 선택"
                                                    helperText={noteText}
                                                />
                                            )}
                                            sx={{ minWidth: { xs: 200, sm: 280 } }}
                                        />
                                    </TableCell>
                                </TableRow>
                            )
                        })}
                    </TableBody>
                </Table>
            </Box>
        </Box>
    )
}

const parseAllNames = (workbook: XLSX.WorkBook, sheetMappings: SheetMappings): ParsedNames => {
    const stationNamesSet = new Set<string>()
    const startNamesSet = new Set<string>()
    const terminalNamesSet = new Set<string>()

    for (const sheetName of Object.values(sheetMappings)) {
        const sheet = workbook.Sheets[sheetName]
        if (!sheet) continue
        const data = XLSX.utils.sheet_to_json<(string | number)[]>(sheet, { header: 1, defval: '' })

        const activeColumns = new Set<number>()

        for (let rowIdx = 3; rowIdx < data.length - 1; rowIdx += 2) {
            const departureRow = data[rowIdx + 1]
            if (!departureRow) continue

            // Collect every train column with a departure here, not just the first one:
            // start/terminal names are only read from these columns, and a train whose
            // names never get mapped is silently skipped by parseSheetWithMapping.
            let hasDepartureTime = false
            departureRow.forEach((value, col) => {
                if (col === 0 || typeof value !== 'number') return
                activeColumns.add(col)
                hasDepartureTime = true
            })
            const name = normalizeStationName(String(data[rowIdx][0]))
            if (name && hasDepartureTime) stationNamesSet.add(name)
        }

        if (data[0]) {
            for (const col of activeColumns) {
                const name = normalizeStationName(String(data[0][col]))
                if (name) startNamesSet.add(name)
            }
        }
        if (data[1]) {
            for (const col of activeColumns) {
                const name = normalizeStationName(String(data[1][col]))
                if (name) terminalNamesSet.add(name)
            }
        }
    }

    return {
        stationNames: [...stationNamesSet].sort(),
        startNames: [...startNamesSet].sort(),
        terminalNames: [...terminalNamesSet].sort(),
    }
}

const parseSheetWithMapping = (
    sheet: XLSX.WorkSheet,
    weekday: string,
    direction: string,
    stationMap: Record<string, string>,
    startMap: Record<string, string>,
    terminalMap: Record<string, string>,
): BulkSubwayTimetableCreateRequest[] => {
    const data = XLSX.utils.sheet_to_json<(string | number)[]>(sheet, { header: 1, defval: '' })
    const startNames = data[0]
    const terminalNames = data[1]
    const trainNumberRow = String(data[TRAIN_NUMBER_ROW_INDEX]?.[0] ?? '').replace(/\s/g, '') === '열차번호'
        ? data[TRAIN_NUMBER_ROW_INDEX]
        : undefined
    const results: BulkSubwayTimetableCreateRequest[] = []

    if (!startNames || !terminalNames) return results

    for (let rowIdx = 3; rowIdx < data.length - 1; rowIdx += 2) {
        const stationName = normalizeStationName(String(data[rowIdx][0]))
        const stationID = stationMap[stationName]
        if (!stationID) continue

        const departureRow = data[rowIdx + 1]
        if (!departureRow) continue

        for (let col = 1; col < startNames.length; col++) {
            const timeValue = departureRow[col]
            if (typeof timeValue !== 'number') continue

            const startName = normalizeStationName(String(startNames[col]))
            const terminalName = normalizeStationName(String(terminalNames[col]))
            const startID = startMap[startName]
            const terminalID = terminalMap[terminalName]
            if (!startID || !terminalID) continue

            const trainNumber = parseTrainNumber(trainNumberRow?.[col])
            results.push({
                stationID,
                startStationID: startID,
                terminalStationID: terminalID,
                departureTime: excelTimeToHHMMSS(timeValue),
                weekday,
                direction,
                ...(trainNumber ? { trainNumber } : {}),
            })
        }
    }
    return results
}

const getMissingMappings = (names: string[], mappings: Record<string, string>) =>
    names.filter((name) => !mappings[name])

const formatMissingMappings = (label: string, names: string[]) => {
    if (names.length === 0) return null
    const preview = names.slice(0, 5).join(', ')
    const suffix = names.length > 5 ? ` 외 ${names.length - 5}개` : ''
    return `${label}: ${preview}${suffix}`
}

// Mirrors the backend duplicate key: stationID | weekday | direction | departureTime.
// Duplicates here mean several file station names were mapped to the same DB station.
const findDuplicateMappingMessage = (
    entries: BulkSubwayTimetableCreateRequest[],
    stationMappings: Record<string, string>,
): string | null => {
    const counts = new Map<string, number>()
    const duplicatedStationIDs = new Set<string>()
    for (const entry of entries) {
        const key = `${entry.stationID}|${entry.weekday}|${entry.direction}|${entry.departureTime}`
        const count = (counts.get(key) ?? 0) + 1
        counts.set(key, count)
        if (count > 1) duplicatedStationIDs.add(entry.stationID)
    }
    if (duplicatedStationIDs.size === 0) return null

    const groups = [...duplicatedStationIDs].map((stationID) => {
        const fileNames = Object.entries(stationMappings)
            .filter(([, id]) => id === stationID)
            .map(([name]) => name)
        return `${stationID} ← ${fileNames.join(', ')}`
    })
    const preview = groups.slice(0, 3).join(' / ')
    const suffix = groups.length > 3 ? ` 외 ${groups.length - 3}개` : ''
    return `중복된 시간표가 있습니다. 같은 DB 역에 매핑된 파일 역명을 확인해주세요: ${preview}${suffix}`
}

export type ExcelMappingDialogProps = {
    open: boolean
    onClose: () => void
    file: File | null
    stations: StationOption[]
    onSuccess: (result: TimetableImportResult) => void
}

export const ExcelMappingDialog = ({
    open,
    onClose,
    file,
    stations,
    onSuccess,
}: ExcelMappingDialogProps) => {
    const theme = useTheme()
    const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))
    const [prefix, setPrefix] = useState('')
    const [stationMappings, setStationMappings] = useState<Record<string, string>>({})
    const [startMappings, setStartMappings] = useState<Record<string, string>>({})
    const [terminalMappings, setTerminalMappings] = useState<Record<string, string>>({})
    const [parsedNames, setParsedNames] = useState<ParsedNames | null>(null)
    const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null)
    const [sheetMappings, setSheetMappings] = useState<SheetMappings | null>(null)
    const [loading, setLoading] = useState(false)
    const [snackbarOpen, setSnackbarOpen] = useState(false)
    const [snackbarMessage, setSnackbarMessage] = useState('')
    const [snackbarSeverity, setSnackbarSeverity] = useState<'error' | 'info'>('error')
    const [matchNotes, setMatchNotes] = useState<Record<string, MatchNote>>({})
    const [preview, setPreview] = useState<TimetableImportPreview | null>(null)

    useEffect(() => {
        if (!file || !open) return
        const load = async () => {
            const arrayBuffer = await file.arrayBuffer()
            const wb = XLSX.read(new Uint8Array(arrayBuffer))
            const defaultSheetMappings = getDefaultSheetMappings(wb)
            setWorkbook(wb)
            setSheetMappings(defaultSheetMappings)
            setParsedNames(parseAllNames(wb, defaultSheetMappings))
            setStationMappings({})
            setStartMappings({})
            setTerminalMappings({})
            setMatchNotes({})
            setPrefix('')
            setPreview(null)
        }
        load()
    }, [file, open])

    const showError = (message: string) => {
        setSnackbarSeverity('error')
        setSnackbarMessage(message)
    }

    const changeSheetMapping = (key: TimetableSheetKey, sheetName: string) => {
        if (!workbook || !sheetMappings) return
        const nextSheetMappings = { ...sheetMappings, [key]: sheetName }
        setSheetMappings(nextSheetMappings)
        setParsedNames(parseAllNames(workbook, nextSheetMappings))
    }

    const autoMap = () => {
        if (!parsedNames) return
        const filtered = prefix ? stations.filter((s) => s.id.startsWith(prefix)) : stations
        const nextNotes: Record<string, MatchNote> = { ...matchNotes }
        const counts = { matched: 0, partial: 0, ambiguous: 0, none: 0 }

        // Mappings already present (including manual edits) are kept as they are.
        const mapNames = (kind: MappingKind, names: string[], current: Record<string, string>) => {
            const next = { ...current }
            for (const name of names) {
                if (next[name]) continue
                const match = matchStationName(name, filtered)
                if (match.status === 'matched') {
                    next[name] = match.station.id
                    if (match.method === 'partial') {
                        counts.partial += 1
                        nextNotes[noteKey(kind, name)] = {
                            stationID: match.station.id,
                            text: `부분 일치로 자동 선택됨 (${match.station.name}) - 확인해주세요`,
                        }
                    } else {
                        counts.matched += 1
                        delete nextNotes[noteKey(kind, name)]
                    }
                } else if (match.status === 'ambiguous') {
                    counts.ambiguous += 1
                    const preview = match.candidates.slice(0, 4).map((c) => `${c.name}(${c.id})`).join(', ')
                    const suffix = match.candidates.length > 4 ? ` 외 ${match.candidates.length - 4}개` : ''
                    nextNotes[noteKey(kind, name)] = { stationID: '', text: `후보가 여러 개입니다: ${preview}${suffix}` }
                } else {
                    counts.none += 1
                    nextNotes[noteKey(kind, name)] = { stationID: '', text: '일치하는 역이 없습니다. 직접 선택해주세요' }
                }
            }
            return next
        }

        setStationMappings(mapNames('station', parsedNames.stationNames, stationMappings))
        setStartMappings(mapNames('start', parsedNames.startNames, startMappings))
        setTerminalMappings(mapNames('terminal', parsedNames.terminalNames, terminalMappings))
        setMatchNotes(nextNotes)

        const unresolved = counts.ambiguous + counts.none
        setSnackbarSeverity('info')
        setSnackbarMessage(
            `자동 매핑: 일치 ${counts.matched}개, 부분 일치 ${counts.partial}개(확인 필요), ` +
            `직접 선택 필요 ${unresolved}개`,
        )
        setSnackbarOpen(true)
    }

    const handleSave = async () => {
        if (preview?.previewID) {
            setLoading(true)
            try {
                const response = await applySubwayTimetableImport(preview.previewID)
                onSuccess(response.data)
                onClose()
            } catch (error) {
                showError('시간표 적용에 실패했습니다. 다시 미리보기를 생성해주세요: ' + (error instanceof Error ? error.message : String(error)))
                setPreview(null)
                setSnackbarOpen(true)
            } finally {
                setLoading(false)
            }
            return
        }
        if (!workbook || !parsedNames || !sheetMappings) return

        const missingSheetMappings = TIMETABLE_SHEET_TYPES
            .filter((sheetType) => !workbook.Sheets[sheetMappings[sheetType.key]])
            .map((sheetType) => sheetType.label)

        if (missingSheetMappings.length > 0) {
            showError(`시트 매핑 누락: ${missingSheetMappings.join(', ')}`)
            setSnackbarOpen(true)
            return
        }

        const missingMessages = [
            formatMissingMappings('역 매핑 누락', getMissingMappings(parsedNames.stationNames, stationMappings)),
            formatMissingMappings('시점역 매핑 누락', getMissingMappings(parsedNames.startNames, startMappings)),
            formatMissingMappings('종점역 매핑 누락', getMissingMappings(parsedNames.terminalNames, terminalMappings)),
        ].filter((message): message is string => message !== null)

        if (missingMessages.length > 0) {
            showError(missingMessages.join(' / '))
            setSnackbarOpen(true)
            return
        }

        const mappedStationIDs = [...new Set(
            Object.entries(stationMappings).filter(([, v]) => v).map(([, v]) => v),
        )]
        if (mappedStationIDs.length === 0) {
            showError('매핑된 역이 없습니다.')
            setSnackbarOpen(true)
            return
        }

        const allEntries: BulkSubwayTimetableCreateRequest[] = []
        for (const sheetType of TIMETABLE_SHEET_TYPES) {
            const sheetName = sheetMappings[sheetType.key]
            const sheet = workbook.Sheets[sheetName]
            if (!sheet) continue
            const entries = parseSheetWithMapping(
                sheet,
                sheetType.weekday,
                sheetType.direction,
                stationMappings,
                startMappings,
                terminalMappings,
            )
            allEntries.push(...entries)
        }

        if (allEntries.length === 0) {
            showError('업로드할 시간표가 없습니다. 엑셀 시트 구조와 시간 값을 확인해주세요.')
            setSnackbarOpen(true)
            return
        }

        const duplicateMessage = findDuplicateMappingMessage(allEntries, stationMappings)
        if (duplicateMessage) {
            showError(duplicateMessage)
            setSnackbarOpen(true)
            return
        }

        setLoading(true)
        try {
            const response = await previewSubwayTimetableImport(mappedStationIDs, allEntries)
            setPreview(response.data)
        } catch (error) {
            showError('시간표 검증에 실패했습니다: ' + (error instanceof Error ? error.message : String(error)))
            setSnackbarOpen(true)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog fullScreen={fullScreen} open={open} onClose={loading ? undefined : onClose} maxWidth="md" fullWidth>
            <DialogTitle>시간표 매핑 및 업로드</DialogTitle>
            <DialogContent dividers>
                {preview && <TimetableImportPreviewPanel preview={preview} />}
                <Box sx={{ display: preview ? 'none' : 'block' }}>
                    {workbook && sheetMappings && (
                        <Box sx={{ mb: 3 }}>
                            <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 700 }}>시트 매핑</Typography>
                            <Box sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
                                gap: 1,
                            }}>
                                {TIMETABLE_SHEET_TYPES.map((sheetType) => (
                                    <Autocomplete
                                        key={sheetType.key}
                                        size="small"
                                        options={workbook.SheetNames}
                                        value={sheetMappings[sheetType.key]}
                                        onChange={(_, value) => changeSheetMapping(sheetType.key, value ?? '')}
                                        renderInput={(params) => (
                                            <TextField
                                                {...params}
                                                label={sheetType.label}
                                                error={!workbook.Sheets[sheetMappings[sheetType.key]]}
                                            />
                                        )}
                                    />
                                ))}
                            </Box>
                        </Box>
                    )}
                    <Box sx={{ mb: 2, display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
                        <TextField
                            label="노선 접두사 (예: K4, K2)"
                            value={prefix}
                            onChange={(e) => setPrefix(e.target.value)}
                            size="small"
                            sx={{ width: { xs: '100%', sm: 220 } }}
                        />
                        <Button onClick={autoMap} variant="outlined" size="small">
                            자동 매핑
                        </Button>
                    </Box>
                    {parsedNames && (
                        <Box>
                            <MappingSection
                                kind="station"
                                title={`역 매핑 (${parsedNames.stationNames.length}개)`}
                                names={parsedNames.stationNames}
                                mappings={stationMappings}
                                stations={stations}
                                prefix={prefix}
                                notes={matchNotes}
                                onChange={setStationMappings}
                            />
                            <MappingSection
                                kind="start"
                                title={`시점역 매핑 (${parsedNames.startNames.length}개)`}
                                names={parsedNames.startNames}
                                mappings={startMappings}
                                stations={stations}
                                prefix={prefix}
                                notes={matchNotes}
                                onChange={setStartMappings}
                            />
                            <MappingSection
                                kind="terminal"
                                title={`종점역 매핑 (${parsedNames.terminalNames.length}개)`}
                                names={parsedNames.terminalNames}
                                mappings={terminalMappings}
                                stations={stations}
                                prefix={prefix}
                                notes={matchNotes}
                                onChange={setTerminalMappings}
                            />
                        </Box>
                    )}
                </Box>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} disabled={loading}>취소</Button>
                {preview && (
                    <Button onClick={() => setPreview(null)} disabled={loading}>매핑 수정</Button>
                )}
                <Button
                    onClick={handleSave}
                    variant="contained"
                    color={preview?.deleteCount ? 'error' : 'primary'}
                    disabled={loading || (!parsedNames && !preview) || (preview !== null && !preview.previewID)}
                    startIcon={loading ? <CircularProgress size={16} /> : undefined}
                >
                    {preview ? '변경사항 적용' : '변경사항 검토'}
                </Button>
            </DialogActions>
            <Snackbar open={snackbarOpen} autoHideDuration={4000} onClose={() => setSnackbarOpen(false)}>
                <Alert severity={snackbarSeverity} onClose={() => setSnackbarOpen(false)} sx={{ width: '100%' }}>
                    {snackbarMessage}
                </Alert>
            </Snackbar>
        </Dialog>
    )
}
