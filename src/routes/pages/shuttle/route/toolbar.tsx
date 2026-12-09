import AddIcon from '@mui/icons-material/Add'
import RefreshIcon from '@mui/icons-material/Refresh'
import { Button } from '@mui/material'
import { GridRowModes } from '@mui/x-data-grid'
import { v4 as uuidv4 } from 'uuid'

import { getShuttleRoute, ShuttleRouteResponse } from '../../../../service/network/shuttle.ts'
import { useShuttleRouteStore, useShuttleRouteGridModelStore } from '../../../../stores/shuttle.ts'
import { GridToolbarAction, GridToolbarLayout } from '../../../components/GridToolbarLayout.tsx'


export const GridToolbar = () => {
    const rowStore = useShuttleRouteStore()
    const rowModesModelStore = useShuttleRouteGridModelStore()
    const fetchShuttleRoute = async () => {
        const response = await getShuttleRoute()
        if (response.status === 200) {
            const responseData = response.data
            rowStore.setRows(responseData.result.map((period: ShuttleRouteResponse) => {
                return {
                    id: uuidv4(),
                    name: period.name,
                    tag: period.tag,
                    korean: period.descriptionKorean,
                    english: period.descriptionEnglish,
                    start: period.startStopID,
                    end: period.endStopID,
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
                name: '',
                tag: '',
                korean: '',
                english: '',
                start: '',
                end: '',
                isNew: true,
            },
            ...rowStore.rows,
        ])
        rowModesModelStore.setRowModesModel(({
            ...rowModesModelStore.rowModesModel,
            [id]: { mode: GridRowModes.Edit, fieldToFocus: 'name' },
        }))
    }

    return (
        <GridToolbarLayout>
            <GridToolbarAction label="새로고침" onClick={fetchShuttleRoute}>
                <RefreshIcon />
            </GridToolbarAction>
            <Button onClick={addRowButtonClicked}>
                <AddIcon />
            </Button>
        </GridToolbarLayout>
    )
}