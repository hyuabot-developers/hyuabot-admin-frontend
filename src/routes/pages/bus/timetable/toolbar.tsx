import AddIcon from '@mui/icons-material/Add'
import RefreshIcon from '@mui/icons-material/Refresh'
import { Autocomplete, TextField } from '@mui/material'
import { GridRowModes } from '@mui/x-data-grid'
import { v4 as uuidv4 } from 'uuid'

import { BusTimetableResponse, getBusTimetables } from '../../../../service/network/bus.ts'
import { useBusTimetableGridModelStore, useBusTimetableStore } from '../../../../stores/bus.ts'
import { reportError } from '../../../../utility/reportError.ts'
import { GridToolbarAction, GridToolbarLayout } from '../../../components/GridToolbarLayout.tsx'

export const GridToolbar = () => {
    const rowStore = useBusTimetableStore()
    const rowModesModelStore = useBusTimetableGridModelStore()

    const fetchBusTimetable = async (routeID: number, startStopID: number) => {
        const timetableResponse = await getBusTimetables(routeID, startStopID)
        if (timetableResponse.status === 200) {
            const responseData = timetableResponse.data
            rowStore.setRows(responseData.result.map((item: BusTimetableResponse) => {
                return {
                    id: uuidv4(),
                    seq: item.seq,
                    dayType: item.dayType,
                    departureTime: item.departureTime,
                }
            }))
        }
    }
    // Add record button click event
    const addRowButtonClicked = () => {
        const id = uuidv4()
        rowStore.setRows([
            {
                id,
                seq: null,
                dayType: 'weekdays',
                departureTime: '00:00:00',
                isNew: true,
            },
            ...rowStore.rows,
        ])
        rowModesModelStore.setRowModesModel(({
            ...rowModesModelStore.rowModesModel,
            [id]: { mode: GridRowModes.Edit, fieldToFocus: 'dayType' },
        }))
    }

    const onChangeSelectedRoute = (routeID: number) => {
        if (routeID === 0) {
            rowStore.setSelectedRouteID(null)
            rowStore.setSelectedStopID(null)
            rowStore.setRows([])
            return
        }
        rowStore.setSelectedRouteID(routeID)
        rowStore.setSelectedStopID(null)
        const route = rowStore.routes.find((r) => r.routeID === routeID)
        if (route) {
            rowStore.setRouteStops(
                rowStore.stops.filter((stop) => (
                    stop.stopID === parseInt(route.startStop.split('(')[1]?.split(')')[0] ?? '0', 10) ||
                    stop.stopID === parseInt(route.endStop.split('(')[1]?.split(')')[0] ?? '0', 10)
                ))
            )
        }
    }

    const onChangeSelectedStop = (stopSeq: number) => {
        if (stopSeq === 0) {
            rowStore.setSelectedStopID(null)
            rowStore.setRows([])
            return
        }
        rowStore.setSelectedStopID(stopSeq)
        fetchBusTimetable(rowStore.selectedRouteID || 0, stopSeq).catch(reportError)
    }

    return (
        <GridToolbarLayout>
            <Autocomplete
                size="small"
                disablePortal={true}
                options={rowStore.routes.map((route) => route.name)}
                sx={{ width: 300, marginRight: 2 }}
                renderInput={(params) => <TextField {...params} label="버스 노선" />}
                onChange={(_, value) => onChangeSelectedRoute(
                    rowStore.routes.find((route) => route.name === value)?.routeID || 0
                )}
            />
            <Autocomplete
                size="small"
                disablePortal={true}
                options={rowStore.routeStops.map((stop) => stop.name)}
                sx={{ width: 300, marginRight: 2 }}
                renderInput={(params) => <TextField {...params} label="버스 정류장" />}
                onChange={(_, value) => onChangeSelectedStop(
                    rowStore.routeStops.find((stop) => stop.name === value)?.stopID || 0
                )}
            />
            <GridToolbarAction label="행 추가" color="primary" onClick={addRowButtonClicked}>
                <AddIcon />
            </GridToolbarAction>
            <GridToolbarAction label="새로고침" onClick={() => {
                if (rowStore.selectedRouteID && rowStore.selectedStopID) {
                    fetchBusTimetable(rowStore.selectedRouteID, rowStore.selectedStopID).catch(reportError)
                }
            }}>
                <RefreshIcon />
            </GridToolbarAction>
        </GridToolbarLayout>
    )
}
