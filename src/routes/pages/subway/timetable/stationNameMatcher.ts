export type StationOption = { id: string, name: string }

// Abbreviations used in the timetable workbooks, mapped to DB station names.
// Keys are the names after the leading line digit is removed ("4이촌" -> "이촌").
export const STATION_NAME_ALIASES: Readonly<Record<string, string>> = {
    신인천: '인천',
    한성대: '한성대입구',
    경마공: '경마공원',
    강남구: '강남구청',
    남동인: '남동인더스파크',
    매탄권: '매탄권선',
    신길온: '신길온천',
    동운: '동대문역사문화공원',
    수원시: '수원시청',
    신수원: '수원',
    동대: '동대문',
    로데오: '압구정로데오',
    소래포: '소래포구',
    총신대: '이수',
    미아4: '미아사거리',
    인천논: '인천논현',
    구룡역: '구룡',
    별가람: '별내별가람',
    성신여: '성신여대입구',
    충무: '충무로',
    평촌동: '평촌',
    숙대입: '숙대입구',
    과천청: '과천정부청사',
    서울: '서울역',
}

export type MatchMethod = 'exact' | 'alias' | 'partial'

export type StationMatch =
    | { status: 'matched', station: StationOption, method: MatchMethod }
    | { status: 'ambiguous', candidates: StationOption[] }
    | { status: 'none' }

// "총신대입구(이수)" -> ["총신대입구(이수)", "총신대입구", "이수"]
const nameVariants = (raw: string): string[] => {
    const name = raw.trim()
    const base = name.replace(/\(.*?\)/g, '').trim()
    const inner = [...name.matchAll(/\((.*?)\)/g)].map((match) => match[1].trim())
    return [...new Set([name, base, ...inner].filter((variant) => variant !== ''))]
}

const resolve = (candidates: StationOption[], method: MatchMethod): StationMatch | null => {
    if (candidates.length === 1) return { status: 'matched', station: candidates[0], method }
    if (candidates.length > 1) return { status: 'ambiguous', candidates }
    return null
}

const MIN_PARTIAL_LENGTH = 2

/**
 * Finds the DB station for a station name written in a timetable workbook.
 * Order: exact name, known abbreviation, then prefix match. Anything that resolves to
 * several stations is reported as ambiguous so the operator chooses, never guessed.
 */
export const matchStationName = (rawName: string, stations: StationOption[]): StationMatch => {
    const variants = nameVariants(rawName)
    const trimmed = (station: StationOption) => station.name.trim()

    // Variants are tried in priority order (full name first), so a full-name hit is never
    // diluted by a station that only matches the text inside the parentheses.
    const firstResolved = (
        method: MatchMethod,
        candidatesFor: (variant: string) => StationOption[],
    ): StationMatch | null => {
        for (const variant of variants) {
            const resolved = resolve(candidatesFor(variant), method)
            if (resolved) return resolved
        }
        return null
    }

    return (
        firstResolved('exact', (variant) => stations.filter((station) => trimmed(station) === variant)) ??
        firstResolved('alias', (variant) => {
            const alias = STATION_NAME_ALIASES[variant]
            return alias === undefined ? [] : stations.filter((station) => trimmed(station) === alias)
        }) ??
        firstResolved('partial', (variant) => stations.filter((station) =>
            (variant.length >= MIN_PARTIAL_LENGTH && trimmed(station).startsWith(variant)) ||
            (trimmed(station).length >= MIN_PARTIAL_LENGTH && variant.startsWith(trimmed(station)))
        )) ??
        { status: 'none' }
    )
}
