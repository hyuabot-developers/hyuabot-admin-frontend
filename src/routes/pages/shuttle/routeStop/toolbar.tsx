import AddIcon from '@mui/icons-material/Add'
import { Autocomplete, TextField } from '@mui/material'
import { GridRowModes } from '@mui/x-data-grid'
import { useEffect } from 'react'
import { v4 as uuidv4 } from 'uuid'

import {
    getShuttleRoute,
    getShuttleRouteStop,
    ShuttleRouteResponse,
    ShuttleRouteStopResponse
} from '../../../../service/network/shuttle.ts'
import {
    useShuttleRouteStopStore,
    useShuttleRouteStopGridModelStore,
} from '../../../../stores/shuttle.ts'
import { reportError } from '../../../../utility/reportError.ts'
import { GridToolbarAction, GridToolbarLayout } from '../../../components/GridToolbarLayout.tsx'

export const GridToolbar = () => {
    const rowStore = useShuttleRouteStopStore()
    const rowModesModelStore = useShuttleRouteStopGridModelStore()
    const fetchShuttleRoute = async () => {
        const response = await getShuttleRoute()
        if (response.status === 200) {
            const responseData = response.data
            rowStore.setRoutes(responseData.result.map((item: ShuttleRouteResponse) => {
                return {
                    id: uuidv4(),
                    name: item.name,
                    tag: item.tag,
                    korean: item.descriptionKorean,
                    english: item.descriptionEnglish,
                    start: item.startStopID,
                    end: item.endStopID,
                }
            }))
        }
    }
    const fetchShuttleStop = async (routeName: string) => {
        const response = await getShuttleRouteStop(routeName)
        if (response.status === 200) {
            const responseData = response.data
            rowStore.setRows(responseData.result.map((item: ShuttleRouteStopResponse) => {
                return {
                    id: uuidv4(),
                    seq: item.seq,
                    stop: item.name,
                    order: item.order,
                    cumulativeTime: item.cumulativeTime,
                }
            }))
        }
    }
    const onChangeSelectedRoute = (value: string | null) => {
        if (value) {
            rowStore.setSelectedRoute(value)
            fetchShuttleStop(value).catch(reportError)
        }
    }
    // Add record button click event
    const addRowButtonClicked = () => {
        const id = uuidv4()
        rowStore.setRows([
            {
                id,
                seq: null,
                stop: '',
                order: 0,
                cumulativeTime: '00:00:00',
                isNew: true,
            },
            ...rowStore.rows,
        ])
        rowModesModelStore.setRowModesModel(({
            ...rowModesModelStore.rowModesModel,
            [id]: { mode: GridRowModes.Edit, fieldToFocus: 'route' },
        }))
    }
    useEffect(() => {
        fetchShuttleRoute().catch(reportError)
    }, [])
    return (
        <GridToolbarLayout>
            <Autocomplete
                size="small"
                disablePortal={true}
                options={rowStore.routes.map((route) => route.name)}
                sx={{ width: 300, marginRight: 2 }}
                renderInput={(params) => <TextField {...params} label="셔틀버스 노선" />}
                onChange={(_, value) => onChangeSelectedRoute(value)}
            />
            <GridToolbarAction label="행 추가" color="primary" onClick={addRowButtonClicked}>
                <AddIcon />
            </GridToolbarAction>
        </GridToolbarLayout>
    )
}
