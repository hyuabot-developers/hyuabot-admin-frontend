import LogOutIcon from '@mui/icons-material/Logout'
import MenuIcon from '@mui/icons-material/Menu'
import {
    AppBar,
    Avatar,
    Box,
    Divider,
    Drawer,
    IconButton,
    List,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    ListSubheader,
    Toolbar,
    Tooltip,
    Typography,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import { createElement, useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'

import {
    getUserInfo,
    isUserProfile,
    logout,
} from '../../service/network/auth.ts'
import { useAuthenticatedStore, useUserInfoStore } from '../../stores/auth.ts'
import { PageState } from '../components/PageState.tsx'
import type { NavigationItem } from '../navigation.tsx'
import { canAccessNavigationItem, navigationItems } from '../navigation.tsx'

const drawerWidth = 272

const navigationGroups: { label: string, paths: string[] }[] = [
    { label: '운영', paths: ['/dashboard', '/operations/holiday-audit', '/inquiry'] },
    { label: '교통', paths: ['/shuttle', '/bus', '/subway'] },
    { label: '캠퍼스 정보', paths: ['/cafeteria', '/readingRoom', '/contact', '/calendar', '/notice'] },
    { label: '시스템', paths: ['/settings', '/admin/users'] },
]

const isActivePath = (pathname: string, path: string) =>
    pathname === path || pathname.startsWith(`${path}/`)

const groupNavigationItems = (items: NavigationItem[]) => {
    const grouped = navigationGroups.map(({ label, paths }) => ({
        label,
        items: paths
            .map((path) => items.find((item) => item.path === path))
            .filter((item): item is NavigationItem => item !== undefined),
    }))
    const groupedPaths = new Set(navigationGroups.flatMap(({ paths }) => paths))
    const rest = items.filter((item) => !groupedPaths.has(item.path))
    if (rest.length > 0) {
        grouped.push({ label: '기타', items: rest })
    }
    return grouped.filter(({ items: groupItems }) => groupItems.length > 0)
}

export default function Home() {
    // Get the store
    const isAuthenticatedStore = useAuthenticatedStore()
    const userInfoStore = useUserInfoStore()
    const theme = useTheme()
    const isDesktop = useMediaQuery(theme.breakpoints.up('md'))
    const [isMobileDrawerOpen, setMobileDrawerOpen] = useState(false)
    const location = useLocation()
    const navigate = useNavigate()
    // Logout
    const logOutButtonClicked = async () => {
        try {
            await logout()
        } catch {
            // 토큰이 만료되어 로그아웃 요청이 실패해도 로그인 화면으로 이동한다.
        } finally {
            window.location.assign('/login')
        }
    }
    useEffect(() => {
        let active = true

        const initializeSession = async () => {
            try {
                const response = await getUserInfo()
                if (!active) {
                    return
                }
                if (response.status !== 200 || !isUserProfile(response.data)) {
                    isAuthenticatedStore.setStatus('unauthenticated')
                    window.location.assign('/login')
                    return
                }
                const responseData = response.data
                userInfoStore.setUserInfo(
                    responseData.username,
                    responseData.nickname,
                    responseData.email,
                    responseData.phone,
                    responseData.permissions,
                )
                isAuthenticatedStore.setStatus('authenticated')
            } catch {
                if (active) {
                    isAuthenticatedStore.setStatus('unauthenticated')
                    window.location.assign('/login')
                }
            }
        }

        void initializeSession()
        return () => {
            active = false
        }
    }, [])
    const menuItems = navigationItems.filter((item) =>
        canAccessNavigationItem(userInfoStore.permissions, item),
    )
    const menuGroups = groupNavigationItems(menuItems)
    const currentItem = menuItems.find((item) => isActivePath(location.pathname, item.path))
    const displayName = userInfoStore.nickname || userInfoStore.username || '관리자'
    const menuItemClicked = (path: string) => {
        void navigate(path)
        setMobileDrawerOpen(false)
    }
    const drawerContent = (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
            <Toolbar sx={{ gap: 1.5, px: { xs: 2, sm: 2.5 } }}>
                <Box
                    component="img"
                    src="/images/hanyangCharacter.png"
                    alt=""
                    sx={{ width: 36, height: 36, borderRadius: 2, bgcolor: 'action.hover', p: 0.25 }}
                />
                <Box sx={{ minWidth: 0 }}>
                    <Typography variant="subtitle1" noWrap sx={{ lineHeight: 1.2 }}>
                        휴아봇 관리자
                    </Typography>
                    <Typography variant="caption" noWrap sx={{ color: 'text.secondary', display: 'block' }}>
                        서비스 운영 콘솔
                    </Typography>
                </Box>
            </Toolbar>
            <Divider />
            <Box
                component="nav"
                aria-label="관리 메뉴"
                sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: 1.5, pb: 2 }}
            >
                {menuGroups.map((group) => (
                    <List
                        key={group.label}
                        dense
                        subheader={(
                            <ListSubheader
                                disableSticky
                                sx={{
                                    bgcolor: 'transparent',
                                    color: 'text.secondary',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    letterSpacing: '0.06em',
                                    lineHeight: 1,
                                    px: 1.5,
                                    pt: 2.5,
                                    pb: 1,
                                }}>
                                {group.label}
                            </ListSubheader>
                        )}
                        sx={{ py: 0 }}
                    >
                        {group.items.map((item) => {
                            const selected = isActivePath(location.pathname, item.path)
                            return (
                                <ListItem key={item.path} disablePadding sx={{ mb: 0.25 }}>
                                    <ListItemButton
                                        selected={selected}
                                        aria-current={selected ? 'page' : undefined}
                                        onClick={() => menuItemClicked(item.path)}
                                        sx={{
                                            minHeight: 44,
                                            px: 1.5,
                                            color: 'text.secondary',
                                            '& .MuiListItemIcon-root': { color: 'inherit', minWidth: 36 },
                                            '&.Mui-selected, &.Mui-selected:hover': {
                                                bgcolor: 'action.selected',
                                                color: 'primary.main',
                                            },
                                        }}
                                    >
                                        <ListItemIcon>
                                            {createElement(item.icon, { fontSize: 'small' })}
                                        </ListItemIcon>
                                        <ListItemText
                                            primary={item.label}
                                            slotProps={{ primary: { sx: { fontWeight: selected ? 700 : 400, fontSize: '0.9375rem' } } }}
                                        />
                                    </ListItemButton>
                                </ListItem>
                            )
                        })}
                    </List>
                ))}
            </Box>
            <Divider />
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 1.5 }}>
                <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: '0.9375rem' }}>
                    {displayName.slice(0, 1)}
                </Avatar>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="body2" noWrap sx={{ fontWeight: 700 }}>
                        {displayName}
                    </Typography>
                    {userInfoStore.email && (
                        <Typography variant="caption" noWrap sx={{ color: 'text.secondary', display: 'block' }}>
                            {userInfoStore.email}
                        </Typography>
                    )}
                </Box>
                <Tooltip title="로그아웃">
                    <IconButton aria-label="로그아웃" onClick={logOutButtonClicked}>
                        <LogOutIcon fontSize="small" />
                    </IconButton>
                </Tooltip>
            </Box>
        </Box>
    )
    if (isAuthenticatedStore.status === 'checking') {
        return <PageState loading label="관리자 정보 확인 중" />
    }
    if (isAuthenticatedStore.status !== 'authenticated') {
        return <PageState loading label="로그인 화면으로 이동 중" />
    }
    return (
        <Box sx={{ display: 'flex', minHeight: '100dvh', bgcolor: 'background.default' }}>
            <AppBar
                component="header"
                position="fixed"
                sx={{
                    zIndex: (currentTheme) => currentTheme.zIndex.drawer + 1,
                    width: { md: `calc(100% - ${drawerWidth}px)` },
                    ml: { md: `${drawerWidth}px` },
                }}
            >
                <Toolbar sx={{ gap: 1, px: { xs: 1.5, sm: 3 } }}>
                    {!isDesktop && (
                        <IconButton
                            edge="start"
                            color="inherit"
                            aria-label="관리 메뉴 열기"
                            onClick={() => setMobileDrawerOpen(true)}
                        >
                            <MenuIcon />
                        </IconButton>
                    )}
                    {currentItem && (
                        <Box
                            aria-hidden
                            sx={{
                                display: 'grid',
                                placeItems: 'center',
                                width: 34,
                                height: 34,
                                borderRadius: 2,
                                bgcolor: 'action.selected',
                                color: 'primary.main',
                                flexShrink: 0,
                            }}
                        >
                            {createElement(currentItem.icon, { fontSize: 'small' })}
                        </Box>
                    )}
                    <Typography variant="h6" component="div" noWrap sx={{ flexGrow: 1, minWidth: 0, ml: 0.5 }}>
                        {currentItem?.label ?? '휴아봇 관리자'}
                    </Typography>
                    {!isDesktop && (
                        <>
                            <Typography
                                variant="body2"
                                noWrap
                                sx={{ display: { xs: 'none', sm: 'block' }, color: 'text.secondary', mr: 0.5 }}
                            >
                                {displayName}
                            </Typography>
                            <Tooltip title="로그아웃">
                                <IconButton color="inherit" aria-label="로그아웃" onClick={logOutButtonClicked}>
                                    <LogOutIcon />
                                </IconButton>
                            </Tooltip>
                        </>
                    )}
                </Toolbar>
            </AppBar>
            <Drawer
                variant={isDesktop ? 'permanent' : 'temporary'}
                open={isDesktop || isMobileDrawerOpen}
                onClose={() => setMobileDrawerOpen(false)}
                ModalProps={{ keepMounted: true }}
                sx={{
                    width: { md: drawerWidth },
                    flexShrink: { md: 0 },
                    '& .MuiDrawer-paper': {
                        width: { xs: 'min(85vw, 300px)', md: drawerWidth },
                        boxSizing: 'border-box',
                    },
                }}
                anchor="left"
            >
                {drawerContent}
            </Drawer>
            <Box
                component="main"
                sx={{
                    flexGrow: 1,
                    minWidth: 0,
                    width: { md: `calc(100% - ${drawerWidth}px)` },
                }}
            >
                <Toolbar />
                <Outlet />
            </Box>
        </Box>
    )
}
