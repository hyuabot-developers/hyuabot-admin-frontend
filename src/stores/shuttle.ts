import { GridRowModesModel } from '@mui/x-data-grid'
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

import { GridModelStore } from './index.ts'

export type ShuttlePeriod = {
    id: string,
    seq: number | null,
    type: string | null,
    start: Date | null,
    end: Date | null,
    isNew: boolean,
}

export type ShuttleHoliday = {
    id: string,
    seq: number | null,
    type: string | null,
    calendarType: string | null,
    date: Date | null,
    isNew: boolean,
}

export type ShuttleTemporaryTimetable = {
    id: string,
    seq: number | null,
    startDate: Date | null,
    endDate: Date | null,
    routeName: string,
    time: string,
    isNew: boolean,
}

export type ShuttleRoute = {
    id: string,
    name: string,
    tag: string,
    korean: string,
    english: string,
    start: string,
    end: string,
    isNew: boolean,
}

export type ShuttleStop = {
    id: string,
    name: string,
    latitude: number,
    longitude: number,
    isNew: boolean,
}

export type ShuttleRouteStop = {
    id: string,
    seq: number | null,
    stop: string,
    order: number,
    cumulativeTime: string,
    isNew: boolean,
}

export type ShuttleTimetable = {
    id: string,
    seq: number | null,
    period: string,
    weekdays: boolean,
    time: string,
    isNew: boolean,
}

export type ShuttleTimetableView = {
    id: string,
    seq: number,
    period: string,
    weekdays: boolean,
    route: string,
    stop: string,
    tag: string,
    time: string,
    group: string
}

export type ShuttlePeriodStore = {
    rows: Array<ShuttlePeriod>,
    setRows: (periods: Array<ShuttlePeriod>) => void,
}

export type ShuttleHolidayStore = {
    rows: Array<ShuttleHoliday>,
    setRows: (holidays: Array<ShuttleHoliday>) => void,
}

export type ShuttleTemporaryTimetableStore = {
    rows: Array<ShuttleTemporaryTimetable>,
    setRows: (rows: Array<ShuttleTemporaryTimetable>) => void,
}

export type ShuttleRouteStore = {
    stops: Array<ShuttleStop>,
    rows: Array<ShuttleRoute>,
    setStops: (stops: Array<ShuttleStop>) => void,
    setRows: (routes: Array<ShuttleRoute>) => void,
}

export type ShuttleStopStore = {
    rows: Array<ShuttleStop>,
    setRows: (stops: Array<ShuttleStop>) => void,
}

export type ShuttleRouteStopStore = {
    selectedRoute: string | null,
    stops: Array<ShuttleStop>,
    routes: Array<ShuttleRoute>,
    rows: Array<ShuttleRouteStop>,
    setSelectedRoute: (route: string) => void,
    setStops: (stops: Array<ShuttleStop>) => void,
    setRoutes: (routes: Array<ShuttleRoute>) => void,
    setRows: (routeStops: Array<ShuttleRouteStop>) => void,
}

export type ShuttleTimetableStore = {
    selectedRoute: string | null,
    routes: Array<ShuttleRoute>,
    rows: Array<ShuttleTimetable>,
    setSelectedRoute: (route: string) => void,
    setRoutes: (routes: Array<ShuttleRoute>) => void,
    setRows: (timetables: Array<ShuttleTimetable>) => void,
}

export type ShuttleTimetableViewStore = {
    rows: Array<ShuttleTimetableView>,
    setRows: (timetables: Array<ShuttleTimetableView>) => void,
}

// Period Store
export const useShuttlePeriodStore = create(
    devtools<ShuttlePeriodStore>(
        (set) => ({
            rows: [],
            setRows: (rows: Array<ShuttlePeriod>) => {
                rows.sort((a, b) => (a.start?.valueOf() ?? Infinity) - (b.start?.valueOf() ?? Infinity))
                set({ rows })
            },
        }),
        { name: 'ShuttlePeriodStore' }
    )
)

export const useShuttlePeriodGridModelStore = create(
    devtools<GridModelStore>(
        (set) => ({
            rowModesModel: {},
            setRowModesModel: (rowModesModel: GridRowModesModel) => set({ rowModesModel }),
        }),
        { name: 'ShuttlePeriodGridModelStore' }
    )
)

// Holiday Store
export const useShuttleHolidayStore = create(
    devtools<ShuttleHolidayStore>(
        (set) => ({
            rows: [],
            setRows: (rows: Array<ShuttleHoliday>) => {
                rows.sort((a, b) => (a.date?.valueOf() ?? Infinity) - (b.date?.valueOf() ?? Infinity))
                set({ rows })
            },
        }),
        { name: 'ShuttleHolidayStore' }
    )
)

export const useShuttleHolidayGridModelStore = create(
    devtools<GridModelStore>(
        (set) => ({
            rowModesModel: {},
            setRowModesModel: (rowModesModel: GridRowModesModel) => set({ rowModesModel }),
        }),
        { name: 'ShuttleHolidayGridModelStore' }
    )
)

// Temporary Timetable Store
export const useShuttleTemporaryTimetableStore = create(
    devtools<ShuttleTemporaryTimetableStore>(
        (set) => ({
            rows: [],
            setRows: (rows: Array<ShuttleTemporaryTimetable>) => set({ rows }),
        }),
        { name: 'ShuttleTemporaryTimetableStore' }
    )
)

export const useShuttleTemporaryTimetableGridModelStore = create(
    devtools<GridModelStore>(
        (set) => ({
            rowModesModel: {},
            setRowModesModel: (rowModesModel: GridRowModesModel) => set({ rowModesModel }),
        }),
        { name: 'ShuttleTemporaryTimetableGridModelStore' }
    )
)

// Route Store
export const useShuttleRouteStore = create(
    devtools<ShuttleRouteStore>(
        (set) => ({
            selectedRoute: null,
            stops: [],
            rows: [],
            setRows: (rows: Array<ShuttleRoute>) => {
                rows.sort((a, b) => (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0))
                set({ rows })
            },
            setStops: (stops: Array<ShuttleStop>) => set({ stops }),
        }),
        { name: 'ShuttleRouteStore' }
    )
)

export const useShuttleRouteGridModelStore = create(
    devtools<GridModelStore>(
        (set) => ({
            rowModesModel: {},
            setRowModesModel: (rowModesModel: GridRowModesModel) => set({ rowModesModel }),
        }),
        { name: 'ShuttleRouteGridModelStore' }
    )
)

// Stop Store
export const useShuttleStopStore = create(
    devtools<ShuttleStopStore>(
        (set) => ({
            rows: [],
            setRows: (rows: Array<ShuttleStop>) => {
                rows.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
                set({ rows })
            },
        }),
        { name: 'ShuttleStopStore' }
    )
)

export const useShuttleStopGridModelStore = create(
    devtools<GridModelStore>(
        (set) => ({
            rowModesModel: {},
            setRowModesModel: (rowModesModel: GridRowModesModel) => set({ rowModesModel }),
        }),
        { name: 'ShuttleStopGridModelStore' }
    )
)

// Route Stop Store
export const useShuttleRouteStopStore = create(
    devtools<ShuttleRouteStopStore>(
        (set) => ({
            selectedRoute: null,
            stops: [],
            routes: [],
            rows: [],
            setSelectedRoute: (route: string) => set({ selectedRoute: route }),
            setStops: (stops: Array<ShuttleStop>) => set({ stops }),
            setRoutes: (routes: Array<ShuttleRoute>) => set({ routes }),
            setRows: (rows: Array<ShuttleRouteStop>) => {
                rows.sort((a, b) => (a.order < b.order ? -1 : a.order > b.order ? 1 : 0))
                set({ rows })
            },
        }),
        { name: 'ShuttleRouteStopStore' }
    )
)

export const useShuttleRouteStopGridModelStore = create(
    devtools<GridModelStore>(
        (set) => ({
            rowModesModel: {},
            setRowModesModel: (rowModesModel: GridRowModesModel) => set({ rowModesModel }),
        }),
        { name: 'ShuttleRouteStopGridModelStore' }
    )
)

// Timetable Store
export const useShuttleTimetableStore = create(
    devtools<ShuttleTimetableStore>(
        (set) => ({
            selectedRoute: null,
            routes: [],
            rows: [],
            setSelectedRoute: (route: string) => set({ selectedRoute: route }),
            setRoutes: (routes: Array<ShuttleRoute>) => set({ routes }),
            setRows: (rows: Array<ShuttleTimetable>) => {
                rows.sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0))
                set({ rows })
            },
        }),
        { name: 'ShuttleTimetableStore' }
    )
)

export const useShuttleTimetableGridModelStore = create(
    devtools<GridModelStore>(
        (set) => ({
            rowModesModel: {},
            setRowModesModel: (rowModesModel: GridRowModesModel) => set({ rowModesModel }),
        }),
        { name: 'ShuttleTimetableGridModelStore' }
    )
)

export const useShuttleTimetableViewStore = create(
    devtools<ShuttleTimetableViewStore>(
        (set) => ({
            rows: [],
            setRows: (rows: Array<ShuttleTimetableView>) => {
                rows.sort((a, b) => (a.seq < b.seq ? -1 : a.seq > b.seq ? 1 : 0))
                set({ rows })
            },
        }),
        { name: 'ShuttleTimetableViewStore' }
    )
)
