import AddIcon from '@mui/icons-material/Add'
import RefreshIcon from '@mui/icons-material/Refresh'
import { GridRowModes } from '@mui/x-data-grid'
import { v4 as uuidv4 } from 'uuid'

import { fetchTemporaryTimetableRows } from './fetchRows.ts'
import {
    useShuttleTemporaryTimetableGridModelStore,
    useShuttleTemporaryTimetableStore,
} from '../../../../stores/shuttle.ts'
import { GridToolbarAction, GridToolbarLayout } from '../../../components/GridToolbarLayout.tsx'

export const GridToolbar = () => {
    const rowStore = useShuttleTemporaryTimetableStore()
    const rowModesModelStore = useShuttleTemporaryTimetableGridModelStore()
    const refreshButtonClicked = async () => {
        rowStore.setRows(await fetchTemporaryTimetableRows())
    }
    const addRowButtonClicked = () => {
        const id = uuidv4()
        rowStore.setRows([
            { id, seq: null, startDate: null, endDate: null, routeName: '', time: '', isNew: true },
            ...rowStore.rows,
        ])
        rowModesModelStore.setRowModesModel({
            ...rowModesModelStore.rowModesModel,
            [id]: { mode: GridRowModes.Edit, fieldToFocus: 'startDate' },
        })
    }

    return (
        <GridToolbarLayout>
            <GridToolbarAction label="새로고침" onClick={refreshButtonClicked}>
                <RefreshIcon />
            </GridToolbarAction>
            <GridToolbarAction label="행 추가" color="primary" onClick={addRowButtonClicked}>
                <AddIcon />
            </GridToolbarAction>
        </GridToolbarLayout>
    )
}
