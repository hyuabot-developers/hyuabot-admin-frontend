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
import { useEffect, useState } from 'react'
import * as XLSX from 'xlsx'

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

type StationOption = { id: string; name: string }

type MappingSectionProps = {
    title: string
    names: string[]
    mappings: Record<string, string>
    stations: StationOption[]
    prefix: string
    onChange: (mappings: Record<string, string>) => void
}

const MappingSection = ({ title, names, mappings, stations, prefix, onChange }: MappingSectionProps) => {
    const filtered = prefix ? stations.filter((s) => s.id.startsWith(prefix)) : stations
    if (names.length === 0) return null
    return (
        <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>{title}</Typography>
            <Table size="small">
                <TableHead>
                    <TableRow>
                        <TableCell sx={{ width: '40%' }}>파일 역명</TableCell>
                        <TableCell>DB 역 매핑</TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {names.map((name) => (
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
                                        />
                                    )}
                                    sx={{ minWidth: 280 }}
                                />
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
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

            const hasDepartureTime = departureRow.some((value, col) => {
                if (col === 0 || typeof value !== 'number') return false
                activeColumns.add(col)
                return true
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
            setPrefix('')
            setPreview(null)
        }
        load()
    }, [file, open])

    const changeSheetMapping = (key: TimetableSheetKey, sheetName: string) => {
        if (!workbook || !sheetMappings) return
        const nextSheetMappings = { ...sheetMappings, [key]: sheetName }
        setSheetMappings(nextSheetMappings)
        setParsedNames(parseAllNames(workbook, nextSheetMappings))
    }

    const autoMap = () => {
        if (!parsedNames) return
        const filtered = prefix ? stations.filter((s) => s.id.startsWith(prefix)) : stations

        const newStation: Record<string, string> = { ...stationMappings }
        const newStart: Record<string, string> = { ...startMappings }
        const newTerminal: Record<string, string> = { ...terminalMappings }

        const findMatch = (name: string) =>
            filtered.find((s) => {
                const dbName = s.name.trim()
                return dbName === name || dbName.includes(name) || name.includes(dbName)
            })

        for (const name of parsedNames.stationNames) {
            const match = findMatch(name)
            if (match) newStation[name] = match.id
        }
        for (const name of parsedNames.startNames) {
            const match = findMatch(name)
            if (match) newStart[name] = match.id
        }
        for (const name of parsedNames.terminalNames) {
            const match = findMatch(name)
            if (match) newTerminal[name] = match.id
        }

        setStationMappings(newStation)
        setStartMappings(newStart)
        setTerminalMappings(newTerminal)
    }

    const handleSave = async () => {
        if (preview?.previewID) {
            setLoading(true)
            try {
                const response = await applySubwayTimetableImport(preview.previewID)
                onSuccess(response.data)
                onClose()
            } catch (error) {
                setSnackbarMessage('시간표 적용에 실패했습니다. 다시 미리보기를 생성해주세요: ' + (error instanceof Error ? error.message : String(error)))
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
            setSnackbarMessage(`시트 매핑 누락: ${missingSheetMappings.join(', ')}`)
            setSnackbarOpen(true)
            return
        }

        const missingMessages = [
            formatMissingMappings('역 매핑 누락', getMissingMappings(parsedNames.stationNames, stationMappings)),
            formatMissingMappings('시점역 매핑 누락', getMissingMappings(parsedNames.startNames, startMappings)),
            formatMissingMappings('종점역 매핑 누락', getMissingMappings(parsedNames.terminalNames, terminalMappings)),
        ].filter((message): message is string => message !== null)

        if (missingMessages.length > 0) {
            setSnackbarMessage(missingMessages.join(' / '))
            setSnackbarOpen(true)
            return
        }

        const mappedStationIDs = [...new Set(
            Object.entries(stationMappings).filter(([, v]) => v).map(([, v]) => v),
        )]
        if (mappedStationIDs.length === 0) {
            setSnackbarMessage('매핑된 역이 없습니다.')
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
            setSnackbarMessage('업로드할 시간표가 없습니다. 엑셀 시트 구조와 시간 값을 확인해주세요.')
            setSnackbarOpen(true)
            return
        }

        const duplicateMessage = findDuplicateMappingMessage(allEntries, stationMappings)
        if (duplicateMessage) {
            setSnackbarMessage(duplicateMessage)
            setSnackbarOpen(true)
            return
        }

        setLoading(true)
        try {
            const response = await previewSubwayTimetableImport(mappedStationIDs, allEntries)
            setPreview(response.data)
        } catch (error) {
            setSnackbarMessage('시간표 검증에 실패했습니다: ' + (error instanceof Error ? error.message : String(error)))
            setSnackbarOpen(true)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onClose={loading ? undefined : onClose} maxWidth="md" fullWidth>
            <DialogTitle>시간표 매핑 및 업로드</DialogTitle>
            <DialogContent dividers>
                {preview && <TimetableImportPreviewPanel preview={preview} />}
                <Box sx={{ display: preview ? 'none' : 'block' }}>
                    {workbook && sheetMappings && (
                        <Box sx={{ mb: 3 }}>
                            <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>시트 매핑</Typography>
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
                    <Box sx={{ mb: 2, display: 'flex', gap: 1, alignItems: 'center' }}>
                        <TextField
                            label="노선 접두사 (예: K4, K2)"
                            value={prefix}
                            onChange={(e) => setPrefix(e.target.value)}
                            size="small"
                            sx={{ width: 220 }}
                        />
                        <Button onClick={autoMap} variant="outlined" size="small">
                            자동 매핑
                        </Button>
                    </Box>
                    {parsedNames && (
                        <Box>
                            <MappingSection
                                title={`역 매핑 (${parsedNames.stationNames.length}개)`}
                                names={parsedNames.stationNames}
                                mappings={stationMappings}
                                stations={stations}
                                prefix={prefix}
                                onChange={setStationMappings}
                            />
                            <MappingSection
                                title={`시점역 매핑 (${parsedNames.startNames.length}개)`}
                                names={parsedNames.startNames}
                                mappings={startMappings}
                                stations={stations}
                                prefix={prefix}
                                onChange={setStartMappings}
                            />
                            <MappingSection
                                title={`종점역 매핑 (${parsedNames.terminalNames.length}개)`}
                                names={parsedNames.terminalNames}
                                mappings={terminalMappings}
                                stations={stations}
                                prefix={prefix}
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
                <Alert severity="error" onClose={() => setSnackbarOpen(false)} sx={{ width: '100%' }}>
                    {snackbarMessage}
                </Alert>
            </Snackbar>
        </Dialog>
    )
}
