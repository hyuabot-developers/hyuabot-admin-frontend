import client from './client.ts'

export type CafeteriaResponse = {
    seq: number,
    campusID: number,
    name: string,
    latitude: number,
    longitude: number,
    breakfastTime: string | null,
    lunchTime: string | null,
    dinnerTime: string | null,
}

export type CreateCafeteriaRequest = {
    id: number,
    campusID: number,
    name: string,
    latitude: number,
    longitude: number,
    breakfastTime: string | null,
    lunchTime: string | null,
    dinnerTime: string | null,
}

export type UpdateCafeteriaRequest = {
    campusID: number,
    name: string,
    latitude: number,
    longitude: number,
    breakfastTime: string | null,
    lunchTime: string | null,
    dinnerTime: string | null,
}

export type MenuResponse = {
    seq: number,
    cafeteriaID: number,
    date: string,
    type: string,
    food: string,
    price: string,
}

export type CafeteriaMenuRequest = {
    date: string,
    type: string,
    food: string,
    price: string,
}

export const getCafeteriaList = async ()=> {
    return await client.get('/api/v1/cafeteria')
}

export const createCafeteria = async (data: CreateCafeteriaRequest) => {
    return await client.post('/api/v1/cafeteria', data)
}

export const updateCafeteria = async (id: number, data: UpdateCafeteriaRequest) => {
    return await client.put(`/api/v1/cafeteria/${id}`, data)
}

export const deleteCafeteria = async (id: number) => {
    return await client.delete(`/api/v1/cafeteria/${id}`)
}

export const getCafeteriaMenuList = async (id: number)=> {
    return await client.get(`/api/v1/cafeteria/${id}/menu`)
}

export const createCafeteriaMenu = async (cafeteriaID: number, data: CafeteriaMenuRequest) => {
    return await client.post(`/api/v1/cafeteria/${cafeteriaID}/menu`, data)
}

export const updateCafeteriaMenu = async (cafeteriaID: number, seq: number, data: CafeteriaMenuRequest) => {
    return await client.put(`/api/v1/cafeteria/${cafeteriaID}/menu/${seq}`, data)
}

export const deleteCafeteriaMenu = async (cafeteriaID: number, seq: number) => {
    return await client.delete(`/api/v1/cafeteria/${cafeteriaID}/menu/${seq}`)
}

export type CafeteriaReportKind = 'sold_out' | 'changed'

export type CafeteriaReportStatus = 'none' | 'hidden' | 'confirmed'

export type CafeteriaReportKindState = {
    count: number,
    status: CafeteriaReportStatus,
    visible: boolean,
    updatedBy: string | null,
    updatedAt: string | null,
}

export type CafeteriaReportMenu = {
    cafeteriaId: number,
    cafeteriaName: string,
    type: string,
    food: string,
    soldOut: CafeteriaReportKindState,
    changed: CafeteriaReportKindState,
}

export type CafeteriaReportsResponse = {
    date: string,
    visibleThreshold: number,
    menus: CafeteriaReportMenu[],
    updatedAt: string,
}

export type CafeteriaReportStatusRequest = {
    cafeteriaId: number,
    type: string,
    food: string,
    kind: CafeteriaReportKind,
    status: CafeteriaReportStatus,
}

export const getCafeteriaReports = async () => {
    return await client.get<CafeteriaReportsResponse>('/api/v1/cafeteria/reports')
}

export const setCafeteriaReportStatus = async (data: CafeteriaReportStatusRequest) => {
    return await client.put<CafeteriaReportKindState>('/api/v1/cafeteria/reports/status', data)
}
