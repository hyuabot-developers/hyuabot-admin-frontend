import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import { Box, Paper, Typography } from '@mui/material'

export default function AccessDenied() {
    return (
        <Box sx={{ px: 2, py: { xs: 4, sm: 8 }, display: 'flex', justifyContent: 'center' }}>
            <Paper
                variant='outlined'
                sx={{ p: { xs: 3, sm: 5 }, maxWidth: 520, width: '100%', textAlign: 'center', borderRadius: 4, boxSizing: 'border-box' }}>
                <Box
                    aria-hidden
                    sx={{
                        display: 'grid',
                        placeItems: 'center',
                        width: 64,
                        height: 64,
                        mx: 'auto',
                        mb: 2.5,
                        borderRadius: '50%',
                        bgcolor: 'action.hover',
                        color: 'text.secondary',
                    }}>
                    <LockOutlinedIcon sx={{ fontSize: 32 }} />
                </Box>
                <Typography variant='h5' component='h1' gutterBottom>
                    관리 권한이 없습니다
                </Typography>
                <Typography variant='body2' sx={{ color: 'text.secondary', lineHeight: 1.7 }}>
                    필요한 관리 영역을 사용할 수 있도록 최고 관리자에게 권한을 요청해 주세요.
                </Typography>
            </Paper>
        </Box>
    )
}
