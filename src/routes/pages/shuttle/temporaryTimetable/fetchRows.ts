import dayjs from 'dayjs'
import { v4 as uuidv4 } from 'uuid'

import { getShuttleTemporaryTimetable, ShuttleTemporaryTimetableResponse } from '../../../../service/network/shuttle.ts'
import { ShuttleTemporaryTimetable } from '../../../../stores/shuttle.ts'

export const fetchTemporaryTimetableRows = async (): Promise<ShuttleTemporaryTimetable[]> => {
    const response = await getShuttleTemporaryTimetable()
    return response.data.result.map((item: ShuttleTemporaryTimetableResponse) => ({
        id: uuidv4(),
        seq: item.seq,
        startDate: dayjs(item.startDate).toDate(),
        endDate: dayjs(item.endDate).toDate(),
        routeName: item.routeName,
        time: item.departureTime,
        isNew: false,
    }))
}
