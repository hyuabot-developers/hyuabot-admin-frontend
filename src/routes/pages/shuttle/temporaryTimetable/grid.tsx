import { Alert } from '@mui/material'
import {
    DataGrid,
    GridColDef,
    GridRowId,
    GridRowModes,
    GridRowModesModel,
} from '@mui/x-data-grid'
import axios from 'axios'
import dayjs from 'dayjs'
import { useState } from 'react'

import { GridToolbar } from './toolbar.tsx'
import {
    createShuttleTemporaryTimetable,
    deleteShuttleTemporaryTimetable,
    getShuttleAllTimetable,
    ShuttleTemporaryTimetableRequest,
    ShuttleTimetableViewResponse,
    updateShuttleTemporaryTimetable,
} from '../../../../service/network/shuttle.ts'
import {
    ShuttleTemporaryTimetable,
    useShuttleTemporaryTimetableGridModelStore,
    useShuttleTemporaryTimetableStore,
} from '../../../../stores/shuttle.ts'
import { useCrudGridColumns } from '../../../components/CrudGridActions.tsx'
import { DataGridPage } from '../../../components/DataGridPage.tsx'
import { GridFeedback } from '../../../components/GridFeedback.tsx'

interface GridProps {
    columns: GridColDef[]
}

class InvalidRowError extends Error {}

const SERVER_ERROR_MESSAGES: Record<string, string> = {
    LOCAL_DATE_NOT_VALID: '날짜가 올바르지 않습니다.',
    LOCAL_TIME_NOT_VALID: '셔틀콕 출발 시간이 올바르지 않습니다.',
    INVALID_DATE_RANGE: '종료 날짜가 시작 날짜보다 빠릅니다.',
    SHUTTLECOCK_STOP_NOT_IN_ROUTE: '셔틀콕을 지나지 않는 노선입니다.',
    SHUTTLE_ROUTE_NOT_FOUND: '없는 노선입니다.',
    SHUTTLE_TEMPORARY_TIMETABLE_NOT_FOUND: '이미 삭제된 임시 차량입니다. 새로고침해 주세요.',
    DUPLICATE_SHUTTLE_TEMPORARY_TIMETABLE: '같은 노선과 시간의 임시 차량이 이미 있습니다.',
}

const saveErrorMessage = (error: unknown) => {
    if (error instanceof InvalidRowError) return error.message
    const code = axios.isAxiosError<{ message?: string }>(error) ? error.response?.data?.message : undefined
    return SERVER_ERROR_MESSAGES[code ?? ''] ?? '데이터 저장에 실패했습니다.'
}

const toRequest = (row: ShuttleTemporaryTimetable): ShuttleTemporaryTimetableRequest => {
    if (!row.startDate || !row.endDate || !row.routeName) {
        throw new InvalidRowError('날짜와 노선을 모두 입력해 주세요.')
    }
    const time = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(row.time.trim())
    if (time === null) {
        throw new InvalidRowError('셔틀콕 출발 시간을 18:00 형식으로 입력해 주세요.')
    }
    return {
        startDate: dayjs(row.startDate).format('YYYY-MM-DD'),
        endDate: dayjs(row.endDate).format('YYYY-MM-DD'),
        routeName: row.routeName,
        departureTime: `${time[1].padStart(2, '0')}:${time[2]}:${time[3] ?? '00'}`,
    }
}

// 안내용이므로 확인에 실패해도 저장 결과에는 영향을 주지 않는다.
const hasSameRegularTrip = async (request: ShuttleTemporaryTimetableRequest) => {
    try {
        const response = await getShuttleAllTimetable()
        return response.data.result.some((item: ShuttleTimetableViewResponse) =>
            item.routeName === request.routeName &&
            item.stopName === 'shuttlecock_o' &&
            item.departureTime === request.departureTime
        )
    } catch {
        return false
    }
}

export const ShuttleTemporaryTimetableGrid = (props: GridProps) => {
    const rowStore = useShuttleTemporaryTimetableStore()
    const rowModesModelStore = useShuttleTemporaryTimetableGridModelStore()
    const [errorSnackbarContent, setErrorSnackbarContent] = useState<string>('')
    const [successSnackbarContent, setSuccessSnackbarContent] = useState<string>('')

    const setRowMode = (id: GridRowId, mode: GridRowModesModel[GridRowId]) => {
        rowModesModelStore.setRowModesModel({ ...rowModesModelStore.rowModesModel, [id]: mode })
    }
    const deleteRowButtonClicked = async (id: GridRowId) => {
        const rowToDelete = rowStore.rows.find((row) => row.id === id)
        if (rowToDelete === undefined || rowToDelete.seq === null) {
            setErrorSnackbarContent('데이터 삭제에 실패했습니다.')
            return
        }
        await deleteShuttleTemporaryTimetable(rowToDelete.seq)
        setSuccessSnackbarContent('데이터 삭제에 성공했습니다.')
        const { rows, setRows } = useShuttleTemporaryTimetableStore.getState()
        setRows(rows.filter((row) => row.id !== id))
    }
    const cancelRowButtonClicked = (id: GridRowId) => {
        setRowMode(id, { mode: GridRowModes.View, ignoreModifications: true })
        if (rowStore.rows.find((row) => row.id === id)?.isNew) {
            rowStore.setRows(rowStore.rows.filter((row) => row.id !== id))
        }
    }
    // 예외가 나면 DataGrid가 행을 편집 상태로 되돌리므로 입력한 값이 남는다.
    const updateRowProcess = async (newRow: ShuttleTemporaryTimetable) => {
        const request = toRequest(newRow)
        const response = newRow.seq === null
            ? await createShuttleTemporaryTimetable(request)
            : await updateShuttleTemporaryTimetable(newRow.seq, request)
        const savedRow = { ...newRow, seq: response.data.seq, time: response.data.departureTime, isNew: false }
        const { rows, setRows } = useShuttleTemporaryTimetableStore.getState()
        setRows(rows.map((row) => row.id === newRow.id ? savedRow : row))
        setSuccessSnackbarContent(await hasSameRegularTrip(request)
            ? '저장했습니다. 정규 시간표에도 같은 노선과 시간의 편이 있어, 함께 운행하는 날에는 앱에 두 번 표시됩니다.'
            : '데이터 저장에 성공했습니다.')
        return savedRow
    }
    const columns = useCrudGridColumns(props.columns, {
        rowModesModel: rowModesModelStore.rowModesModel,
        onEdit: (id) => setRowMode(id, { mode: GridRowModes.Edit }),
        onSave: (id) => setRowMode(id, { mode: GridRowModes.View }),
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
            <Alert severity="info" sx={{ borderRadius: 0 }}>
                앱에는 &quot;임시&quot; 표시 없이 일반 편으로 보이며, 운휴일에는 나오지 않습니다.
                {' '}앱의 전체 시간표 화면에는 운행 당일(04:00부터)에만 나옵니다.
                {' '}00:00~03:59 출발은 앱에서 전날 운행으로 취급되므로 전날 날짜로 등록해 주세요.
            </Alert>
            <DataGrid
                showToolbar={true}
                columns={columns}
                rows={rowStore.rows}
                rowModesModel={rowModesModelStore.rowModesModel}
                editMode="row"
                onRowModesModelChange={rowModesModelStore.setRowModesModel}
                processRowUpdate={updateRowProcess}
                onProcessRowUpdateError={(error) => setErrorSnackbarContent(saveErrorMessage(error))}
                slots={{ toolbar: GridToolbar }}
            />
        </DataGridPage>
    )
}
