import type { EmployeeFormValues } from '@/types/employee'

export type FormErrors = Partial<Record<keyof EmployeeFormValues, string>>

const NAME = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ .'-]*$/
const EXT = /^(jr|sr|ii|iii|iv|v|vi)\.?$/i
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE = /^(09\d{9}|\+639\d{9})$/

const squash = (s: string) => s.trim().replace(/\s+/g, ' ')

export function validateEmployee(v: EmployeeFormValues): { errors: FormErrors; clean: EmployeeFormValues } {
    const clean: EmployeeFormValues = {
        f_name: squash(v.f_name),
        m_name: squash(v.m_name),
        l_name: squash(v.l_name),
        ext_name: squash(v.ext_name),
        email: v.email.trim().toLowerCase(),
        phone: v.phone.replace(/[\s-]/g, ''),
    }
    const errors: FormErrors = {}

    const checkName = (key: 'f_name' | 'm_name' | 'l_name', label: string, required: boolean) => {
        const value = clean[key]
        if (!value) { if (required) errors[key] = `${label} is required.`; return }
        if (value.length > 50) errors[key] = `${label} must be 50 characters or fewer.`
        else if (!NAME.test(value)) errors[key] = `${label} may only contain letters, spaces, hyphens, apostrophes and periods.`
    }
    checkName('f_name', 'First name', true)
    checkName('m_name', 'Middle name', false)
    checkName('l_name', 'Last name', true)

    if (clean.ext_name && !EXT.test(clean.ext_name)) errors.ext_name = 'Use Jr., Sr., II, III, IV, V or VI.'

    if (!clean.email) errors.email = 'Email is required.'
    else if (clean.email.length > 254 || !EMAIL.test(clean.email)) errors.email = 'Enter a valid email address.'

    if (!clean.phone) errors.phone = 'Phone is required.'
    else if (!PHONE.test(clean.phone)) errors.phone = 'Use 09XXXXXXXXX or +639XXXXXXXXX.'

    return { errors, clean }
}
