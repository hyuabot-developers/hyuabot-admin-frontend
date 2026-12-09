import CancelIcon from '@mui/icons-material/Close'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import EditIcon from '@mui/icons-material/EditOutlined'
import SaveIcon from '@mui/icons-material/SaveOutlined'
import { useTheme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import {
    GridActionsCellItem,
    GridColDef,
    GridRowId,
    GridRowModes,
    GridRowModesModel,
} from '@mui/x-data-grid'

type CrudGridActionsOptions = {
    rowModesModel: GridRowModesModel,
    onEdit: (id: GridRowId) => void,
    onSave: (id: GridRowId) => void,
    onCancel: (id: GridRowId) => void,
    onDelete: (id: GridRowId) => void | Promise<void>,
    // 삭제 요청이 예외로 끝났을 때 호출된다. (axios는 2xx 외 응답을 예외로 던진다)
    onDeleteError?: (error: unknown) => void,
}

export const createCrudGridActionsColumn = ({
    rowModesModel,
    onEdit,
    onSave,
    onCancel,
    onDelete,
    onDeleteError,
}: CrudGridActionsOptions): GridColDef => ({
    field: 'actions',
    headerName: '동작',
    type: 'actions',
    width: 100,
    cellClassName: 'actions',
    getActions: ({ id }) => {
        const isEditing = rowModesModel[id]?.mode === GridRowModes.Edit
        if (isEditing) {
            return [
                <GridActionsCellItem
                    label='저장'
                    key='save'
                    icon={<SaveIcon />}
                    color='primary'
                    onClick={() => onSave(id)}
                />,
                <GridActionsCellItem
                    label='취소'
                    key='cancel'
                    icon={<CancelIcon />}
                    onClick={() => onCancel(id)}
                />,
            ]
        }
        return [
            <GridActionsCellItem
                label='수정'
                key='edit'
                icon={<EditIcon />}
                onClick={() => onEdit(id)}
            />,
            <GridActionsCellItem
                label='삭제'
                key='delete'
                icon={<DeleteIcon />}
                onClick={() => {
                    Promise.resolve()
                        .then(() => onDelete(id))
                        .catch((error: unknown) => onDeleteError?.(error))
                }}
            />,
        ]
    },
})

/**
 * Appends the CRUD action column. On narrow screens the action column is moved to the front
 * so that save/cancel stay reachable without scrolling the grid horizontally.
 */
export const useCrudGridColumns = (
    columns: GridColDef[],
    options: CrudGridActionsOptions,
): GridColDef[] => {
    const theme = useTheme()
    const isCompact = useMediaQuery(theme.breakpoints.down('sm'))
    const actionsColumn = createCrudGridActionsColumn(options)
    return isCompact ? [actionsColumn, ...columns] : [...columns, actionsColumn]
}
