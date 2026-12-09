import AddIcon from '@mui/icons-material/Add'
import RefreshIcon from '@mui/icons-material/Refresh'
import UploadFileIcon from '@mui/icons-material/UploadFile'
import { Alert, Autocomplete, Snackbar, TextField } from '@mui/material'
import { GridRowModes } from '@mui/x-data-grid'
import { ChangeEvent, useRef, useState } from 'react'
import { v4 as uuidv4 } from 'uuid'

import { ExcelMappingDialog } from './ExcelMappingDialog.tsx'
import {
    getSubwayTimetableByStation,
    SubwayTimetable,
} from '../../../../service/network/subway.ts'
import { useSubwayTimetableGridModelStore, useSubwayTimetableStore } from '../../../../stores/subway.ts'
import { reportError } from '../../../../utility/reportError.ts'
import { GridToolbarAction, GridToolbarLayout } from '../../../components/GridToolbarLayout.tsx'

export const GridToolbar = () => {
    const rowStore = useSubwayTimetableStore()
    const rowModesModelStore = useSubwayTimetableGridModelStore()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [snackbarOpen, setSnackbarOpen] = useState(false)
    const [snackbarMessage, setSnackbarMessage] = useState('')
    const [snackbarSeverity, setSnackbarSeverity] = useState<'success' | 'error'>('success')
    const [mappingDialogOpen, setMappingDialogOpen] = useState(false)
    const [selectedFile, setSelectedFile] = useState<File | null>(null)

    const fetchSubwayTimetable = async (stationID: string, direction: string, weekday: string) => {
        const timetableResponse = await getSubwayTimetableByStation(stationID, direction, weekday)
        if (timetableResponse.status === 200) {
            const responseData = timetableResponse.data
            const { stations } = useSubwayTimetableStore.getState()
            rowStore.setRows(responseData.result.map((item: SubwayTimetable) => {
                return {
                    id: uuidv4(),
                    seq: item.seq,
                    startStation: stations.find((station) => station.id === item.startStationID)
                        ? `${stations.find((station) => station.id === item.startStationID)?.name} (${item.startStationID})`
                        : item.startStationID,
                    terminalStation: stations.find((station) => station.id === item.terminalStationID)
                        ? `${stations.find((station) => station.id === item.terminalStationID)?.name} (${item.terminalStationID})`
                        : item.terminalStationID,
                    departureTime: item.departureTime,
                    trainNumber: item.trainNumber ?? '',
                    weekday: item.weekday,
                    direction: item.direction,
                    isNew: false,
                }
            }))
        }
    }

    const addRowButtonClicked = () => {
        const { selectedStationID, selectedWeekday, selectedDirection } = useSubwayTimetableStore.getState()
        const id = uuidv4()
        if (!selectedStationID || !selectedWeekday || !selectedDirection) {
            return
        }
        rowStore.setRows([
            {
                id,
                seq: null,
                startStation: '',
                terminalStation: '',
                departureTime: '00:00:00',
                trainNumber: '',
                isNew: true,
            },
            ...rowStore.rows,
        ])
        rowModesModelStore.setRowModesModel(({
            ...rowModesModelStore.rowModesModel,
            [id]: { mode: GridRowModes.Edit, fieldToFocus: 'departureTime' },
        }))
    }

    const onChangeSelectedStationID = (stationID: string) => {
        if (stationID === '') {
            rowStore.setSelectedStationID(null)
            rowStore.setRows([])
            return
        }
        rowStore.setSelectedStationID(stationID)
        if (rowStore.selectedDirection && rowStore.selectedWeekday) {
            fetchSubwayTimetable(stationID, rowStore.selectedDirection, rowStore.selectedWeekday).catch(reportError)
        }
    }

    const onChangeSelectedDirection = (direction: string) => {
        if (direction === '') {
            rowStore.setSelectedDirection(null)
            rowStore.setRows([])
            return
        }
        rowStore.setSelectedDirection(direction == '상행' ? 'up' : 'down')
        if (rowStore.selectedStationID && rowStore.selectedWeekday) {
            fetchSubwayTimetable(rowStore.selectedStationID, direction == '상행' ? 'up' : 'down', rowStore.selectedWeekday).catch(reportError)
        }
    }

    const onChangeSelectedWeekday = (weekday: string) => {
        if (weekday === '') {
            rowStore.setSelectedWeekday(null)
            rowStore.setRows([])
            return
        }
        rowStore.setSelectedWeekday(weekday == '평일' ? 'weekdays' : 'weekends')
        if (rowStore.selectedStationID && rowStore.selectedDirection) {
            fetchSubwayTimetable(rowStore.selectedStationID, rowStore.selectedDirection, weekday == '평일' ? 'weekdays' : 'weekends').catch(reportError)
        }
    }

    const uploadButtonClicked = () => {
        fileInputRef.current?.click()
    }

    const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file) return
        setSelectedFile(file)
        setMappingDialogOpen(true)
        event.target.value = ''
    }

    const handleUploadSuccess = ({ deleteCount, createCount, updateCount }: { deleteCount: number; createCount: number; updateCount: number }) => {
        setSnackbarMessage(`${createCount}건 추가, ${updateCount}건 변경, ${deleteCount}건 삭제 완료`)
        setSnackbarSeverity('success')
        setSnackbarOpen(true)
        const { selectedStationID, selectedDirection, selectedWeekday } = useSubwayTimetableStore.getState()
        if (selectedStationID && selectedDirection && selectedWeekday) {
            fetchSubwayTimetable(selectedStationID, selectedDirection, selectedWeekday).catch(reportError)
        }
    }

    return (
        <GridToolbarLayout>
            <Autocomplete
                size="small"
                disablePortal={true}
                options={rowStore.stations.map((station) => `${station.name} (${station.id})`)}
                sx={{ width: 300, marginRight: 2 }}
                renderInput={(params) => <TextField {...params} label="전철역" />}
                onChange={(_, value) => onChangeSelectedStationID(
                    rowStore.stations.find((station) => `${station.name} (${station.id})` === value)?.id || ''
                )}
            />
            <Autocomplete
                size="small"
                disablePortal={true}
                options={['상행', '하행']}
                sx={{ width: 300, marginRight: 2 }}
                renderInput={(params) => <TextField {...params} label="행선" />}
                onChange={(_, value) => onChangeSelectedDirection(
                    value || ''
                )}
            />
            <Autocomplete
                size="small"
                disablePortal={true}
                options={['평일', '주말']}
                sx={{ width: 300, marginRight: 2 }}
                renderInput={(params) => <TextField {...params} label="요일" />}
                onChange={(_, value) => onChangeSelectedWeekday(
                    value || ''
                )}
            />
            <input
                type="file"
                accept=".xlsx,.xls"
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={onFileChange}
            />
            <GridToolbarAction label="행 추가" color="primary" onClick={addRowButtonClicked}>
                <AddIcon />
            </GridToolbarAction>
            <GridToolbarAction label="파일에서 가져오기" onClick={uploadButtonClicked}>
                <UploadFileIcon />
            </GridToolbarAction>
            <GridToolbarAction label="새로고침" onClick={() => {
                if (rowStore.selectedStationID && rowStore.selectedDirection && rowStore.selectedWeekday) {
                    fetchSubwayTimetable(rowStore.selectedStationID, rowStore.selectedDirection, rowStore.selectedWeekday).catch(reportError)
                }
            }}>
                <RefreshIcon />
            </GridToolbarAction>
            <ExcelMappingDialog
                open={mappingDialogOpen}
                onClose={() => setMappingDialogOpen(false)}
                file={selectedFile}
                stations={rowStore.stations}
                onSuccess={handleUploadSuccess}
            />
            <Snackbar open={snackbarOpen} autoHideDuration={3000} onClose={() => setSnackbarOpen(false)}>
                <Alert onClose={() => setSnackbarOpen(false)} severity={snackbarSeverity} sx={{ width: '100%' }}>
                    {snackbarMessage}
                </Alert>
            </Snackbar>
        </GridToolbarLayout>
    )
}
