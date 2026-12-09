import { Tooltip } from '@mui/material'
import { styled } from '@mui/material/styles'
import { Toolbar, ToolbarButton } from '@mui/x-data-grid'
import type { ReactNode } from 'react'

import { reportError } from '../../utility/reportError.ts'

/**
 * Responsive layout for Data Grid toolbars.
 *
 * Filters (Autocomplete, TextField, Select) share the available width and wrap onto their own
 * rows on narrow screens, while action buttons stay grouped at the end. Fixed widths that pages
 * set on individual filters are overridden here so that every toolbar behaves the same way.
 */
export const GridToolbarLayout = styled(Toolbar)(({ theme }) => ({
    // 기본 Toolbar는 flex-basis가 1px이라 필터가 여러 줄로 감기면 열 헤더를 덮는다.
    '&&': {
        flex: '0 0 auto',
    },
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: theme.spacing(1),
    minHeight: 60,
    padding: theme.spacing(1.25, 1.5),
    borderBottom: `1px solid ${(theme.vars ?? theme).palette.divider}`,
    '& > .MuiAutocomplete-root, & > .MuiFormControl-root, & > .MuiTextField-root': {
        flex: '1 1 220px',
        width: 'auto',
        minWidth: 0,
        maxWidth: 320,
        margin: 0,
    },
    [theme.breakpoints.down('sm')]: {
        padding: theme.spacing(1),
        '& > .MuiAutocomplete-root, & > .MuiFormControl-root, & > .MuiTextField-root': {
            flexBasis: '100%',
            maxWidth: 'none',
        },
    },
}))

type GridToolbarActionProps = {
    label: string,
    onClick: () => unknown,
    disabled?: boolean,
    color?: 'default' | 'primary',
    children: ReactNode,
}

/** Icon-only toolbar button with an accessible name and a tooltip. */
export function GridToolbarAction({ label, onClick, disabled, color = 'default', children }: GridToolbarActionProps) {
    const button = (
        <ToolbarButton
            aria-label={label}
            disabled={disabled}
            color={color}
            onClick={() => {
                // 새로고침 등 비동기 핸들러의 실패가 처리되지 않은 Promise로 남지 않도록 한다.
                Promise.resolve()
                    .then(onClick)
                    .catch(reportError)
            }}
        >
            {children}
        </ToolbarButton>
    )
    if (disabled) {
        return <span>{button}</span>
    }
    return <Tooltip title={label}>{button}</Tooltip>
}
