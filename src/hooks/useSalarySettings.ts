import { useCallback, useState } from 'react'
import { readStoredData } from '@/lib/backup'
import { DEFAULT_SALARY_SETTINGS, type SalaryBonus, type SalaryChange, type SalarySettings, type SalaryVacation } from '@/lib/salary'

const STORAGE_KEY = 'mandatory-payments/salary/v1'

function load(): SalarySettings {
  try {
    const parsed = readStoredData()?.salarySettings
      ?? (JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<SalarySettings>)
    return {
      ...DEFAULT_SALARY_SETTINGS,
      ...parsed,
      bonuses: Array.isArray(parsed.bonuses) ? parsed.bonuses : [],
      salaryChanges: Array.isArray(parsed.salaryChanges) ? parsed.salaryChanges : [],
      vacations: Array.isArray(parsed.vacations) ? parsed.vacations : [],
    }
  } catch {
    return DEFAULT_SALARY_SETTINGS
  }
}

export function useSalarySettings() {
  const [settings, setSettings] = useState<SalarySettings>(load)

  const update = useCallback((patch: Partial<SalarySettings>) => {
    setSettings((s) => ({ ...s, ...patch }))
  }, [])

  const addBonus = useCallback((bonus: SalaryBonus) => {
    setSettings((s) => ({ ...s, bonuses: [...s.bonuses, bonus] }))
  }, [])

  const removeBonus = useCallback((id: string) => {
    setSettings((s) => ({ ...s, bonuses: s.bonuses.filter((bonus) => bonus.id !== id) }))
  }, [])

  const saveSalaryChange = useCallback((change: SalaryChange) => {
    setSettings((s) => ({
      ...s,
      salaryChanges: [...s.salaryChanges.filter((item) => item.date !== change.date), change]
        .sort((a, b) => a.date.localeCompare(b.date)),
    }))
  }, [])

  const removeSalaryChange = useCallback((date: string) => {
    setSettings((s) => ({ ...s, salaryChanges: s.salaryChanges.filter((change) => change.date !== date) }))
  }, [])

  const saveVacation = useCallback((vacation: SalaryVacation) => {
    setSettings((s) => ({
      ...s,
      vacations: [...s.vacations.filter(({ id }) => id !== vacation.id), vacation]
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    }))
  }, [])

  const removeVacation = useCallback((id: string) => {
    setSettings((s) => ({ ...s, vacations: s.vacations.filter((vacation) => vacation.id !== id) }))
  }, [])

  return { settings, restore: setSettings, update, addBonus, removeBonus, saveSalaryChange, removeSalaryChange, saveVacation, removeVacation }
}
