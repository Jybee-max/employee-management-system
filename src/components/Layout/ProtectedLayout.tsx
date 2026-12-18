import { Box, Flex, HStack, Spinner, Text } from '@chakra-ui/react'
import { Navigate, Outlet } from 'react-router-dom'
import Header from '@/components/Layout/Header'
import { useAuth } from '@/hooks/useAuth'

export default function ProtectedLayout() {
    const { session, loading, email, isAdmin } = useAuth()

    if (loading) {
        return (
            <Flex minH='100vh' align='center' justify='center'>
                <Spinner />
            </Flex>
        )
    }
    if (!session) return <Navigate to='/login' replace />

    return (
        <Flex direction='column' minH='100vh' w='100%'>
            <Header />
            <HStack justify='flex-end' px={{ base: 4, md: 6 }} py='0.5rem' borderBottomWidth='1px' bg='bg.subtle'>
                <Text fontSize='0.8125rem' color='fg.muted' truncate>{email} · {isAdmin ? 'Admin' : 'Staff'}</Text>
            </HStack>
            <Box as='main' flex='1' w='100%' p={{ base: 4, md: 6 }}>
                <Outlet />
            </Box>
        </Flex>
    )
}