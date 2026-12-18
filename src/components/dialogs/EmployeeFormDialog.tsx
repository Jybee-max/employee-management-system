import { useState, type FormEvent } from 'react'
import { Button, CloseButton, Dialog, Field, Input, Portal, SimpleGrid } from '@chakra-ui/react'
import { EMPTY_EMPLOYEE_FORM, EMPLOYEE_FIELDS, type Employee, type EmployeeFormValues } from '@/types/employee'
import { validateEmployee, type FormErrors } from '@/utils/validation'

interface EmployeeFormDialogProps {
    open: boolean
    employee: Employee | null
    onClose: () => void
    onSubmit: (values: EmployeeFormValues) => Promise<void>
}

const MAX_LENGTH: Partial<Record<keyof EmployeeFormValues, number>> = { email: 254, phone: 14, ext_name: 5 }

export default function EmployeeFormDialog({ open, employee, onClose, onSubmit }: EmployeeFormDialogProps) {
    const [values, setValues] = useState<EmployeeFormValues>(() => (employee ? { f_name: employee.f_name, m_name: employee.m_name, l_name: employee.l_name, ext_name: employee.ext_name, email: employee.email, phone: employee.phone } : EMPTY_EMPLOYEE_FORM))
    const [errors, setErrors] = useState<FormErrors>({})
    const [saving, setSaving] = useState(false)

    const handleChange = (key: keyof EmployeeFormValues, value: string) => {
        setValues((prev) => ({ ...prev, [key]: value }))
        if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
    }

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()
        const { errors: found, clean } = validateEmployee(values)
        setErrors(found)
        if (Object.keys(found).length > 0) return
        setSaving(true)
        try {
            await onSubmit(clean)
            onClose()
        } finally {
            setSaving(false)
        }
    }

    return (
        <Dialog.Root open={open} onOpenChange={(details) => { if (!details.open) onClose() }} placement='center'>
            <Portal>
                <Dialog.Backdrop />
                <Dialog.Positioner px='1rem'>
                    <Dialog.Content maxW='32rem' borderRadius='sm'>
                        <form onSubmit={handleSubmit} noValidate>
                            <Dialog.Header>
                                <Dialog.Title fontSize='1.125rem'>{employee ? 'Update Employee' : 'Add Employee'}</Dialog.Title>
                            </Dialog.Header>
                            <Dialog.Body>
                                <SimpleGrid columns={{ base: 1, md: 2 }} gap='0.875rem'>
                                    {EMPLOYEE_FIELDS.map((field) => (
                                        <Field.Root key={field.key} required={field.required} invalid={!!errors[field.key]}>
                                            <Field.Label fontSize='0.8125rem'>{field.label}</Field.Label>
                                            <Input type={field.type ?? 'text'} value={values[field.key]} onChange={(e) => handleChange(field.key, e.target.value)} placeholder={field.placeholder} maxLength={MAX_LENGTH[field.key] ?? 50} h='2.5rem' fontSize='0.875rem' />
                                            <Field.ErrorText fontSize='0.75rem'>{errors[field.key]}</Field.ErrorText>
                                        </Field.Root>
                                    ))}
                                </SimpleGrid>
                            </Dialog.Body>
                            <Dialog.Footer gap='0.5rem'>
                                <Button type='button' variant='outline' size='sm' onClick={onClose}>Cancel</Button>
                                <Button type='submit' size='sm' loading={saving}>{employee ? 'Update' : 'Add'}</Button>
                            </Dialog.Footer>
                            <Dialog.CloseTrigger asChild>
                                <CloseButton size='sm' />
                            </Dialog.CloseTrigger>
                        </form>
                    </Dialog.Content>
                </Dialog.Positioner>
            </Portal>
        </Dialog.Root>
    )
}
