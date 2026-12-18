import { useRef, useState, type FormEvent } from 'react'
import { Box, Button, Field, Heading, IconButton, Input, Stack, Text } from '@chakra-ui/react'
import { LuEye, LuEyeOff } from 'react-icons/lu'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

type LoginValues = { email: string; password: string }

const MAX_ATTEMPTS = 5
const LOCKOUT_MS = 30_000

const LOGIN_FIELDS: { name: keyof LoginValues; label: string; type: string; placeholder: string; autoComplete: string }[] = [
    { name: 'email', label: 'Email', type: 'email', placeholder: 'name@company.com', autoComplete: 'email' },
    { name: 'password', label: 'Password', type: 'password', placeholder: 'Enter your password', autoComplete: 'current-password' },
]

export default function LoginForm() {
    const navigate = useNavigate()
    const { session, login } = useAuth()
    const [values, setValues] = useState<LoginValues>({ email: '', password: '' })
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const failures = useRef(0)
    const lockedUntil = useRef(0)

    if (session) return <Navigate to='/dashboard' replace />

    const handleChange = (name: keyof LoginValues, value: string) => {
        if (error) setError('')
        setValues((prev) => ({ ...prev, [name]: value }))
    }

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()
        if (!values.email.trim() || !values.password) {
            setError('Please enter your email and password.')
            return
        }
        const wait = lockedUntil.current - Date.now()
        if (wait > 0) {
            setError(`Too many failed attempts. Try again in ${Math.ceil(wait / 1000)} seconds.`)
            return
        }
        setSubmitting(true)
        const ok = await login(values.email, values.password)
        setSubmitting(false)
        if (ok) {
            failures.current = 0
            navigate('/dashboard', { replace: true })
            return
        }
        failures.current += 1
        if (failures.current >= MAX_ATTEMPTS) {
            failures.current = 0
            lockedUntil.current = Date.now() + LOCKOUT_MS
            setError('Too many failed attempts. Please wait 30 seconds before trying again.')
        } else {
            setError('Invalid email or password.')
        }
        setValues((prev) => ({ ...prev, password: '' }))
    }

    return (
        <Box as='form' onSubmit={handleSubmit} w='100%' maxW='26rem' bg='bg.panel' borderWidth='1px' borderRadius='sm' p={{ base: '1.25rem', md: '2rem' }} boxShadow='sm'>
            <Stack gap='1.25rem'>
                <Stack gap='0.25rem'>
                    <Heading fontSize={{ base: '1.375rem', md: '1.5rem' }} fontWeight='600' lineHeight='1.3'>Sign in</Heading>
                    <Text fontSize='0.875rem' color='fg.muted'>Employee Management System</Text>
                </Stack>

                <Stack gap='1rem'>
                    {LOGIN_FIELDS.map((field) => {
                        const isPassword = field.name === 'password'
                        const inputType = isPassword && showPassword ? 'text' : field.type
                        return (
                            <Field.Root key={field.name} required>
                                <Field.Label fontSize='0.875rem' fontWeight='500'>{field.label}</Field.Label>
                                <Box position='relative' w='100%'>
                                    <Input type={inputType} value={values[field.name]} onChange={(e) => handleChange(field.name, e.target.value)} placeholder={field.placeholder} autoComplete={field.autoComplete} h='2.75rem' fontSize='0.9375rem' pr={isPassword ? '2.75rem' : '0.875rem'} />
                                    {isPassword && (
                                        <IconButton aria-label={showPassword ? 'Hide password' : 'Show password'} variant='ghost' size='sm' position='absolute' right='0.25rem' top='50%' transform='translateY(-50%)' onClick={() => setShowPassword((prev) => !prev)}>
                                            {showPassword ? <LuEyeOff /> : <LuEye />}
                                        </IconButton>
                                    )}
                                </Box>
                            </Field.Root>
                        )
                    })}
                </Stack>

                {error && <Text fontSize='0.8125rem' color='fg.error' role='alert'>{error}</Text>}

                <Button type='submit' w='100%' h='2.75rem' fontSize='0.9375rem' fontWeight='500' loading={submitting}>
                    Sign in
                </Button>
            </Stack>
        </Box>
    )
}
