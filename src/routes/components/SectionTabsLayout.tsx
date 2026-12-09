import { Box, Tab, Tabs } from '@mui/material'
import type { SyntheticEvent } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'

type SectionTab = {
    label: string,
    path: string,
}

type SectionTabsLayoutProps = {
    basePath: string,
    tabs: SectionTab[],
}

export function SectionTabsLayout({ basePath, tabs }: SectionTabsLayoutProps) {
    const location = useLocation()
    const navigate = useNavigate()
    const currentPath = location.pathname.slice(basePath.length + 1).split('/')[0]
    const selectedTab = tabs.some(({ path }) => path === currentPath) ? currentPath : false

    const handleTabChange = (_: SyntheticEvent, path: string) => {
        void navigate(`${basePath}/${path}`)
    }

    return (
        <Box
            sx={(theme) => ({
                bgcolor: 'background.default',
                display: 'flex',
                flexDirection: 'column',
                // AppBar(Toolbar) 높이를 뺀 나머지를 채워 Data Grid의 autoPageSize가 동작하도록 한다.
                height: 'calc(100dvh - 56px)',
                [`${theme.breakpoints.up('xs')} and (orientation: landscape)`]: {
                    height: 'calc(100dvh - 48px)',
                },
                [theme.breakpoints.up('sm')]: {
                    height: 'calc(100dvh - 64px)',
                },
                minHeight: 484,
            })}>
            <Box
                component='nav'
                aria-label='세부 메뉴'
                sx={{
                    bgcolor: 'background.paper',
                    borderBottom: 1,
                    borderColor: 'divider',
                    flexShrink: 0,
                    px: { xs: 0, sm: 1, lg: 2 },
                }}>
                <Tabs
                    value={selectedTab}
                    onChange={handleTabChange}
                    variant='scrollable'
                    scrollButtons='auto'
                    allowScrollButtonsMobile>
                    {tabs.map(({ label, path }) => (
                        <Tab key={path} label={label} value={path} />
                    ))}
                </Tabs>
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'auto' }}>
                <Outlet />
            </Box>
        </Box>
    )
}
