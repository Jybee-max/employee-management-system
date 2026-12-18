import { useEffect, useState } from 'react'
import { EMPLOYEE_TABLE, type Employee, type EmployeeFormValues } from '@/types/employee'
import { decryptPhone, encryptPhone } from '@/utils/crypto'
import { notifyTransaction } from '@/utils/notify'
import { supabaseRest } from '@/utils/supabaseRest'

const sortByFirstName = (list: Employee[]) => [...list].sort((a, b) => a.f_name.localeCompare(b.f_name))

// Non-admins never download email or phone at all.
const PUBLIC_COLUMNS = 'id,f_name,m_name,l_name,ext_name'

export function useEmployees(isAdmin: boolean) {
    const [employees, setEmployees] = useState<Employee[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        let active = true
        const columns = isAdmin ? '*' : PUBLIC_COLUMNS
        supabaseRest<Employee[]>(`${EMPLOYEE_TABLE}?select=${columns}&order=f_name.asc`).then(async ({ ok, data }) => {
            if (!active) return
            if (ok && Array.isArray(data)) {
                const rows = await Promise.all(
                    data.map(async (row) => ({
                        ...row,
                        email: isAdmin ? (row.email ?? '') : '',
                        phone: isAdmin ? await decryptPhone(row.phone ?? '') : '',
                    })),
                )
                if (!active) return
                setEmployees(sortByFirstName(rows))
            }
            setLoading(false)
        })
        return () => { active = false }
    }, [isAdmin])

    const addEmployee = async (values: EmployeeFormValues) => {
        if (!isAdmin) { notifyTransaction(false, '', 'Only admins can add employees'); return }
        try {
            const body = { ...values, phone: await encryptPhone(values.phone) }
            const { ok, data } = await supabaseRest<Employee[]>(EMPLOYEE_TABLE, {
                method: 'POST',
                headers: { Prefer: 'return=representation' },
                body: JSON.stringify(body),
            })
            if (ok && data?.[0]) setEmployees((prev) => sortByFirstName([...prev, { ...data[0], phone: values.phone }]))
            notifyTransaction(ok, 'Employee added', 'Failed to add employee')
        } catch {
            notifyTransaction(false, '', 'Failed to add employee')
        }
    }

    const updateEmployee = async (id: string, values: EmployeeFormValues) => {
        if (!isAdmin) { notifyTransaction(false, '', 'Only admins can update employees'); return }
        try {
            const body = { ...values, phone: await encryptPhone(values.phone) }
            const { ok } = await supabaseRest<Employee[]>(`${EMPLOYEE_TABLE}?id=eq.${encodeURIComponent(id)}`, {
                method: 'PATCH',
                headers: { Prefer: 'return=representation' },
                body: JSON.stringify(body),
            })
            if (ok) setEmployees((prev) => sortByFirstName(prev.map((emp) => (emp.id === id ? { ...emp, ...values } : emp))))
            notifyTransaction(ok, 'Employee updated', 'Failed to update employee')
        } catch {
            notifyTransaction(false, '', 'Failed to update employee')
        }
    }

    const deleteEmployee = async (id: string) => {
        if (!isAdmin) { notifyTransaction(false, '', 'Only admins can delete employees'); return }
        const { ok } = await supabaseRest<null>(`${EMPLOYEE_TABLE}?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' })
        if (ok) setEmployees((prev) => prev.filter((emp) => emp.id !== id))
        notifyTransaction(ok, 'Employee deleted', 'Failed to delete employee')
    }

    return { employees, loading, addEmployee, updateEmployee, deleteEmployee }
}
