import {
    DataGrid,
    GridColDef,
    GridEventListener, GridRowId, GridRowModes,
    GridRowModesModel
} from '@mui/x-data-grid'
import { useState } from 'react'

import { GridToolbar } from './toolbar.tsx'
import {
    createSubwayTimetable,
    deleteSubwayTimetable,
    updateSubwayTimetable
} from '../../../../service/network/subway.ts'
import {
    GridSubwayTimetable,
    useSubwayTimetableGridModelStore,
    useSubwayTimetableStore
} from '../../../../stores/subway.ts'
import { useCrudGridColumns } from '../../../components/CrudGridActions.tsx'
import { DataGridPage } from '../../../components/DataGridPage.tsx'
import { GridFeedback } from '../../../components/GridFeedback.tsx'



interface GridProps {
    columns: GridColDef[]
}

export const SubwayTimetableGrid = (props: GridProps) => {
    const rowStore = useSubwayTimetableStore()
    const rowModesModelStore = useSubwayTimetableGridModelStore()
    const [errorSnackbarContent, setErrorSnackbarContent] = useState<string>('')
    const [successSnackbarContent, setSuccessSnackbarContent] = useState<string>('')

    const rowEditStopped: GridEventListener<'rowEditStop'> = (params, event) => {
        if (event.defaultMuiPrevented) {
            return
        }
        const editedRow = rowStore.rows.find((row) => row.id === params.id)
        return editedRow
    }
    // Button click event
    const editRowButtonClicked = (id: GridRowId) => {
        rowModesModelStore.setRowModesModel({ ...rowModesModelStore.rowModesModel, [id]: { mode: GridRowModes.Edit } })
    }
    const saveRowButtonClicked = (id: GridRowId) => {
        rowModesModelStore.setRowModesModel({ ...rowModesModelStore.rowModesModel, [id]: { mode: GridRowModes.View } })
    }
    const deleteRowButtonClicked = async (id: GridRowId) => {
        const rowToDelete = rowStore.rows.find((row) => row.id === id)
        if (rowToDelete === undefined || rowToDelete.seq == null) { setErrorSnackbarContent('데이터 삭제에 실패했습니다.'); return }
        const { selectedStationID } = useSubwayTimetableStore.getState()
        if (selectedStationID == null) { setErrorSnackbarContent('데이터 삭제에 실패했습니다.'); return }
        const response = await deleteSubwayTimetable(selectedStationID, rowToDelete.seq)
        if (response.status !== 204) {
            setErrorSnackbarContent('데이터 삭제에 실패했습니다.')
            return
        }
        setSuccessSnackbarContent('데이터 삭제에 성공했습니다.')
        rowStore.setRows(rowStore.rows.filter((row) => row.id !== id))
    }
    const cancelRowButtonClicked = (id: GridRowId) => {
        rowModesModelStore.setRowModesModel({ ...rowModesModelStore.rowModesModel, [id]: { mode: GridRowModes.View, ignoreModifications: true } })
        const editedRow = rowStore.rows.find((row) => row.id === id)
        if (editedRow?.isNew) {
            rowStore.setRows(rowStore.rows.filter((row) => row.id !== id))
        }
    }
    const updateRowProcess = async (newRow: GridSubwayTimetable) => {
        if (
            newRow.startStation === '' ||
            newRow.terminalStation === '' ||
            newRow.departureTime === ''
        ) {
            setErrorSnackbarContent('올바른 데이터가 아닙니다.')
            rowStore.setRows(rowStore.rows.filter((row) => row.id !== newRow.id))
            return { ...newRow, _action: 'delete' }
        }
        const { selectedStationID, selectedDirection, selectedWeekday } = useSubwayTimetableStore.getState()
        if (selectedStationID == null || selectedDirection == null || selectedWeekday == null) {
            setErrorSnackbarContent('올바른 데이터가 아닙니다.')
            rowStore.setRows(rowStore.rows.filter((row) => row.id !== newRow.id))
            return { ...newRow, _action: 'delete' }
        }
        if (newRow.isNew) {
            const response = await createSubwayTimetable(
                selectedStationID,
                {
                    direction: selectedDirection,
                    weekday: selectedWeekday,
                    departureTime: newRow.departureTime,
                    trainNumber: newRow.trainNumber.trim() || null,
                    startStationID: newRow.startStation.split('(')[1].split(')')[0],
                    terminalStationID: newRow.terminalStation.split('(')[1].split(')')[0],
                }
            )
            if (response.status !== 201) {
                setErrorSnackbarContent('데이터 저장에 실패했습니다.')
                rowStore.setRows(rowStore.rows.filter((row) => row.id !== newRow.id))
                return { ...newRow, _action: 'delete' }
            }
        } else if (newRow.seq !== null) {
            const response = await updateSubwayTimetable(
                selectedStationID,
                newRow.seq,
                {
                    direction: selectedDirection,
                    weekday: selectedWeekday,
                    departureTime: newRow.departureTime,
                    trainNumber: newRow.trainNumber.trim() || null,
                    startStationID: newRow.startStation.split('(')[1].split(')')[0],
                    terminalStationID: newRow.terminalStation.split('(')[1].split(')')[0],
                }
            )
            if (response.status !== 200) {
                setErrorSnackbarContent('데이터 저장에 실패했습니다.')
                return { ...newRow, _action: 'delete' }
            }
        } else {
            setErrorSnackbarContent('데이터 저장에 실패했습니다.')
            return { ...newRow, _action: 'delete' }
        }
        setSuccessSnackbarContent('데이터 저장에 성공했습니다.')
        const updatedRow = { ...newRow, isNew: false }
        rowStore.setRows(rowStore.rows.map((row) => row.id === newRow.id ? updatedRow : row))
        return updatedRow
    }
    const rowModesModelChanged = (newRowModesModel: GridRowModesModel) => {
        rowModesModelStore.setRowModesModel(newRowModesModel)
    }
    const columns = useCrudGridColumns(props.columns, {
        rowModesModel: rowModesModelStore.rowModesModel,
        onEdit: editRowButtonClicked,
        onSave: saveRowButtonClicked,
        onCancel: cancelRowButtonClicked,
        onDelete: deleteRowButtonClicked,
        onDeleteError: () => setErrorSnackbarContent('데이터 삭제에 실패했습니다.'),
    })
    // Render
    return (
        <DataGridPage>
            <GridFeedback
                error={errorSnackbarContent}
                success={successSnackbarContent}
                onErrorClose={() => setErrorSnackbarContent('')}
                onSuccessClose={() => setSuccessSnackbarContent('')}
            />
            <div style={{ height: '100%', width: '100%' }}>
                <DataGrid
                    showToolbar={true}
                    columns={columns}
                    rows={rowStore.rows}
                    rowModesModel={rowModesModelStore.rowModesModel}
                    editMode="row"
                    onRowModesModelChange={rowModesModelChanged}
                    onRowEditStop={rowEditStopped}
                    processRowUpdate={updateRowProcess}
                    onProcessRowUpdateError={() => setErrorSnackbarContent('데이터 저장에 실패했습니다.')}
                    slots={{ toolbar: GridToolbar }}
                    isCellEditable={(params) => params.colDef.field !== 'actions'}
                    initialState={{
                        sorting: {
                            sortModel: [
                                { field: 'departureTime', sort: 'asc' }
                            ]
                        },
                    }}
                    autoPageSize={true}
                    hideFooterPagination={false}
                />
            </div>
        </DataGridPage>
    )
}
