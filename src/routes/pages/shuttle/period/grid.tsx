import {
    DataGrid,
    GridColDef,
    GridEventListener,
    GridRowId,
    GridRowModes,
    GridRowModesModel
} from '@mui/x-data-grid'
import dayjs from 'dayjs'
import { useState } from 'react'

import { GridToolbar } from './toolbar.tsx'
import { createShuttlePeriod, deleteShuttlePeriod, updateShuttlePeriod } from '../../../../service/network/shuttle.ts'
import { ShuttlePeriod, useShuttlePeriodGridModelStore, useShuttlePeriodStore } from '../../../../stores/shuttle.ts'
import { useCrudGridColumns } from '../../../components/CrudGridActions.tsx'
import { DataGridPage } from '../../../components/DataGridPage.tsx'
import { GridFeedback } from '../../../components/GridFeedback.tsx'


interface GridProps {
    columns: GridColDef[]
}

export const ShuttlePeriodGrid = (props: GridProps) => {
    const rowStore = useShuttlePeriodStore()
    const rowModesModelStore = useShuttlePeriodGridModelStore()
    const [errorSnackbarContent, setErrorSnackbarContent] = useState<string>('')
    const [successSnackbarContent, setSuccessSnackbarContent] = useState<string>('')

    const rowEditStopped: GridEventListener<'rowEditStop'> = (params, event) => {
        if (event.defaultMuiPrevented) {
            return
        }
        const editedRow = rowStore.rows.find((row) => row.id === params.id)
        if (editedRow?.isNew) {
            rowStore.setRows(rowStore.rows.map((row) => {
                if (row.id === params.id) {
                    return { ...row, isNew: false }
                }
                return row
            }))
        }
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
        if (rowToDelete === undefined || rowToDelete.seq === null) { setErrorSnackbarContent('데이터 삭제에 실패했습니다.'); return }
        const response = await deleteShuttlePeriod(rowToDelete.seq)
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
    const updateRowProcess = async (newRow: ShuttlePeriod) => {
        if (newRow.type === null || newRow.start === null || newRow.end === null) {
            setErrorSnackbarContent('올바른 데이터가 아닙니다.')
            rowStore.setRows(rowStore.rows.filter((row) => row.id !== newRow.id))
            return { ...newRow, _action: 'delete' }
        }
        if (!newRow.isNew && newRow.seq !== null) {
            if (newRow.start > newRow.end) {
                setErrorSnackbarContent('날짜 범위가 올바르지 않습니다.')
                return { ...newRow, _action: 'revert' }
            }
            const response = await updateShuttlePeriod(newRow.seq, {
                type: newRow.type,
                start: dayjs(newRow.start).format('YYYY-MM-DD HH:mm:ss'),
                end: dayjs(newRow.end).format('YYYY-MM-DD HH:mm:ss'),
            })
            if (response.status !== 200) {
                setErrorSnackbarContent('데이터 저장에 실패했습니다.')
                return { ...newRow, _action: 'revert' }
            }
            setSuccessSnackbarContent('데이터 저장에 성공했습니다.')
            return newRow
        } else {
            if (newRow.start > newRow.end) {
                setErrorSnackbarContent('날짜 범위가 올바르지 않습니다.')
                rowStore.setRows(rowStore.rows.filter((row) => row.id !== newRow.id))
                return { ...newRow, _action: 'delete' }
            }
            const response = await createShuttlePeriod({
                type: newRow.type,
                start: dayjs(newRow.start).format('YYYY-MM-DD HH:mm:ss'),
                end: dayjs(newRow.end).format('YYYY-MM-DD HH:mm:ss'),
            })
            if (response.status !== 201) {
                setErrorSnackbarContent('데이터 저장에 실패했습니다.')
                rowStore.setRows(rowStore.rows.filter((row) => row.id !== newRow.id))
                return { ...newRow, _action: 'delete' }
            }
            setSuccessSnackbarContent('데이터 저장에 성공했습니다.')
            const updatedRow = { ...newRow, isNew: false, seq: response.data.seq }
            rowStore.setRows(rowStore.rows.map((row) => row.id === newRow.id ? updatedRow : row))
            return updatedRow
        }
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
            />
        </DataGridPage>
    )
}
