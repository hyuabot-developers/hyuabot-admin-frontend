import LoginOutlinedIcon from '@mui/icons-material/LoginOutlined'
import { Alert, Box, Button, Paper, Snackbar, Stack, TextField, Typography } from '@mui/material'
import { AxiosError } from 'axios'
import { useState } from 'react'

import { login } from '../../service/network/auth.ts'

export default function Login() {
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [snackbarOpened, setSnackbarOpened] = useState(false)
    const [errorMessage, setErrorMessage] = useState('')

    const showError = (message: string) => {
        setErrorMessage(message)
        setSnackbarOpened(true)
    }

    const handleLogin = async () => {
        try {
            const response = await login({ username, password })
            if (response?.status === 201) {
                window.location.href = '/'
            }
        } catch (error) {
            const err = error as AxiosError
            if (err.response?.status === 401) {
                showError('아이디나 비밀번호가 일치하지 않습니다.')
            } else if (err.response?.status === 429) {
                const retryAfterSeconds = Number(err.response.headers['retry-after'])
                const minutes = Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
                    ? Math.ceil(retryAfterSeconds / 60)
                    : 15
                showError(`로그인 시도가 너무 많습니다. ${minutes}분 후 다시 시도하세요.`)
            }
        }
    }

    const canSubmit = Boolean(username && password)

    return (
        <Box
            component='main'
            sx={{
                display: 'grid',
                placeItems: 'center',
                minHeight: '100dvh',
                px: 2,
                py: 4,
                boxSizing: 'border-box',
                bgcolor: 'background.default',
                backgroundImage: (theme) => theme.vars
                    ? `radial-gradient(circle at 50% 0%, rgba(${theme.vars.palette.primary.mainChannel} / 0.14), transparent 60%)`
                    : 'none',
            }}>
            <Snackbar
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
                open={snackbarOpened}
                autoHideDuration={3000}
                onClose={() => setSnackbarOpened(false)}>
                <Alert severity='error' variant='filled' sx={{ width: '100%' }}>
                    {errorMessage}
                </Alert>
            </Snackbar>
            <Paper
                variant='outlined'
                sx={{
                    width: '100%',
                    maxWidth: 400,
                    p: { xs: 3, sm: 4 },
                    borderRadius: 4,
                    boxSizing: 'border-box',
                    boxShadow: '0 20px 48px -28px rgba(14, 74, 132, 0.45)',
                }}>
                <Stack spacing={1.25} sx={{ alignItems: 'center', textAlign: 'center', mb: 3 }}>
                    <Box
                        component='img'
                        src='/images/hanyangCharacter.png'
                        alt='휴아봇 로고'
                        sx={{ width: 80, height: 80, borderRadius: 3, bgcolor: 'action.hover', p: 0.75, boxSizing: 'border-box' }}
                    />
                    <Typography variant='h5' component='h1'>
                        휴아봇 관리자
                    </Typography>
                    <Typography variant='body2' sx={{ color: 'text.secondary' }}>
                        서비스 운영 콘솔에 로그인하세요.
                    </Typography>
                </Stack>
                <Stack
                    component='form'
                    spacing={2}
                    noValidate
                    onSubmit={(event) => {
                        event.preventDefault()
                        if (canSubmit) void handleLogin()
                    }}>
                    <TextField
                        id='username'
                        label='아이디'
                        variant='outlined'
                        fullWidth
                        autoFocus
                        autoComplete='username'
                        value={username}
                        onChange={(e) => {
                            setUsername(e.target.value)
                        }}
                    />
                    <TextField
                        id='password'
                        label='비밀번호'
                        type='password'
                        variant='outlined'
                        fullWidth
                        autoComplete='current-password'
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                    <Button
                        type='submit'
                        disabled={!canSubmit}
                        variant='contained'
                        color='primary'
                        size='large'
                        fullWidth
                        startIcon={<LoginOutlinedIcon />}
                        sx={{ minHeight: 48 }}>
                        로그인
                    </Button>
                </Stack>
            </Paper>
        </Box>
    )
}
