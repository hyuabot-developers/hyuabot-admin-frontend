import { GridColDef, GridEditDateCell, GridRenderEditCellParams } from '@mui/x-data-grid'
import dayjs from 'dayjs'
import { useEffect, useState } from 'react'

import { fetchTemporaryTimetableRows } from './fetchRows.ts'
import { ShuttleTemporaryTimetableGrid } from './grid.tsx'
import { getShuttleRoute, ShuttleRouteResponse } from '../../../../service/network/shuttle.ts'
import { ShuttleTemporaryTimetable, useShuttleTemporaryTimetableStore } from '../../../../stores/shuttle.ts'
import { reportError } from '../../../../utility/reportError.ts'

const dateValueFormatter = (value: Date | null) => value ? dayjs(value).format('YYYY-MM-DD') : ''

// 대부분 하루짜리이므로, 종료 날짜를 따로 고르기 전까지는 시작 날짜를 따라가게 한다.
const StartDateEditCell = (params: GridRenderEditCellParams) => (
    <GridEditDateCell
        {...params}
        onValueChange={async (_, newStart) => {
            const { startDate, endDate } = params.api.getRowWithUpdatedValues(params.id, 'startDate') as ShuttleTemporaryTimetable
            if (endDate === null || endDate.valueOf() === startDate?.valueOf()) {
                await params.api.setEditCellValue({ id: params.id, field: 'endDate', value: newStart })
            }
        }}
    />
)

export default function TemporaryTimetable() {
    const setRows = useShuttleTemporaryTimetableStore((state) => state.setRows)
    const [routes, setRoutes] = useState<ShuttleRouteResponse[]>([])
    useEffect(() => {
        async function fetchData() {
            const [routeResponse, rows] = await Promise.all([getShuttleRoute(), fetchTemporaryTimetableRows()])
            setRoutes(routeResponse.data.result)
            setRows(rows)
        }
        fetchData().catch(reportError)
    }, [setRows])

    const statusOf = (row: ShuttleTemporaryTimetable) => {
        if (row.isNew || row.startDate === null || row.endDate === null) return ''
        if (routes.length > 0 && !routes.some((route) => route.name === row.routeName)) return '없는 노선'
        const today = dayjs()
        if (today.isBefore(row.startDate, 'day')) return '예정'
        return today.isAfter(row.endDate, 'day') ? '종료' : '운행 중'
    }
    const columns: GridColDef[] = [
        {
            field: 'startDate',
            headerName: '시작 날짜',
            minWidth: 170,
            flex: 1,
            type: 'date',
            valueFormatter: dateValueFormatter,
            renderEditCell: StartDateEditCell,
            editable: true,
            headerAlign: 'center',
            align: 'center',
        },
        {
            field: 'endDate',
            headerName: '종료 날짜',
            minWidth: 170,
            flex: 1,
            type: 'date',
            valueFormatter: dateValueFormatter,
            editable: true,
            headerAlign: 'center',
            align: 'center',
        },
        {
            field: 'routeName',
            headerName: '노선',
            minWidth: 280,
            flex: 2,
            type: 'singleSelect',
            valueOptions: routes.map((route) => ({
                value: route.name,
                label: `${route.name} · ${route.descriptionKorean}`,
            })),
            editable: true,
            headerAlign: 'center',
            align: 'center',
        },
        {
            field: 'time',
            headerName: '셔틀콕 출발 시간',
            description: '예: 18:00',
            minWidth: 150,
            flex: 1,
            type: 'string',
            editable: true,
            headerAlign: 'center',
            align: 'center',
        },
        {
            field: 'status',
            headerName: '상태',
            minWidth: 110,
            valueGetter: (_, row: ShuttleTemporaryTimetable) => statusOf(row),
            headerAlign: 'center',
            align: 'center',
        },
    ]

    return (
        <ShuttleTemporaryTimetableGrid columns={columns} />
    )
}
