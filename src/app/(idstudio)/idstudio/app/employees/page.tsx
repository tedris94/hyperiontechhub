'use client'

import { useRouter } from 'next/navigation'
import Employees from '@/components/idstudio/Employees'

export default function EmployeesPage() {
  const router = useRouter()
  return (
    <Employees
      onNavigate={(page) => {
        if (page === 'designer') router.push('/idstudio/app/designer')
        else router.push('/idstudio/app')
      }}
    />
  )
}
