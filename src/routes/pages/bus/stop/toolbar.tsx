import AddIcon from '@mui/icons-material/Add'
import RefreshIcon from '@mui/icons-material/Refresh'
import SearchIcon from '@mui/icons-material/Search'
import { GridRowModes } from '@mui/x-data-grid'
import { useState } from 'react'
import { v4 as uuidv4 } from 'uuid'

import { GbisStopDialog } from './GbisStopDialog.tsx'
import { BusStopResponse, getBusStops } from '../../../../service/network/bus.ts'
import { useBusStopGridModelStore, useBusStopStore } from '../../../../stores/bus.ts'
import { GridToolbarAction, GridToolbarLayout } from '../../../components/GridToolbarLayout.tsx'

export const GridToolbar = () => {
    const rowStore = useBusStopStore()
    const rowModesModelStore = useBusStopGridModelStore()
    const [dialogOpen, setDialogOpen] = useState(false)

    const fetchBusStop = async () => {
        const response = await getBusStops()
        if (response.status === 200) {
            const responseData = response.data
            rowStore.setRows(responseData.result.map((item: BusStopResponse) => {
                return {
                    id: uuidv4(),
                    stopID: item.id,
                    name: item.name,
                    latitude: item.latitude,
                    longitude: item.longitude,
                    districtCode: item.districtCode,
                    mobileNumber: item.mobileNumber,
                }
            }))
        }
    }

    const addRowButtonClicked = () => {
        const id = uuidv4()
        rowStore.setRows([
            {
                id,
                stopID: 0,
                name: '',
                latitude: 0,
                longitude: 0,
                districtCode: 2,
                mobileNumber: '',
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
            <GridToolbarAction label="GBIS에서 검색" onClick={() => setDialogOpen(true)}>
                <SearchIcon />
            </GridToolbarAction>
            <GridToolbarAction label="새로고침" onClick={fetchBusStop}>
                <RefreshIcon />
            </GridToolbarAction>
            <GridToolbarAction label="행 추가" color="primary" onClick={addRowButtonClicked}>
                <AddIcon />
            </GridToolbarAction>
            <GbisStopDialog
                open={dialogOpen}
                onClose={() => setDialogOpen(false)}
                onSuccess={fetchBusStop}
                existingStopIDs={useBusStopStore.getState().rows.map((r) => r.stopID)}
            />
        </GridToolbarLayout>
    )
}
