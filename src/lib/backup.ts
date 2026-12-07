import { z } from 'zod'
import type { SalarySettings } from '@/lib/salary'
import type { PaymentsState } from '@/types/payment'

const PAYMENTS_STORAGE_KEY = 'mandatory-payments/v1'

export interface BackupData {
  payments: PaymentsState
  salarySettings: SalarySettings
}

const id = z.string().min(1).refine((value) => !Object.hasOwn(Object.prototype, value))
const timestamp = z.iso.datetime({ offset: true })
const periodKey = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)
const money = z.number().nonnegative()
const dueDay = z.number().int().min(1).max(31)
const bill = z.object({ name: z.string().min(1), amount: money, dueDay })
const payment = bill.extend({ id, note: z.string().optional(), createdAt: timestamp })
const historyItem = bill.extend({
  paymentId: id,
  paid: z.boolean(),
  paidAt: timestamp.optional(),
  settledAt: timestamp.optional(),
})
const salaryChange = z.object({ date: z.iso.date(), gross: money })
const vacation = z.object({
  id,
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  payout: z.object({ date: z.iso.date(), gross: money.positive() }).optional(),
}).refine(({ startDate, endDate }) => startDate <= endDate)

const backupSchema = z.object({
  format: z.literal('mandatory-payments'),
  version: z.literal(1),
  payments: z.object({
    payments: z.array(payment).refine((items) => new Set(items.map((item) => item.id)).size === items.length),
    periodKey,
    periodLabel: z.string().min(1),
    paidMap: z.record(id, timestamp),
    history: z.array(z.object({
      id,
      key: periodKey,
      label: z.string().min(1),
      closedAt: timestamp,
      items: z.array(historyItem)
        .refine((items) => new Set(items.map((item) => item.paymentId)).size === items.length),
    })).refine((items) => new Set(items.map((item) => item.id)).size === items.length),
  }),
  salarySettings: z.object({
    grossSalary: money,
    advanceDay: dueDay,
    salaryDay: dueDay,
    salaryMonthOffset: z.union([z.literal(0), z.literal(1)]),
    advanceMode: z.enum(['days', 'percent']),
    advancePercent: z.number().min(0).max(100),
    bonuses: z.array(salaryChange.extend({ id }))
      .refine((items) => new Set(items.map((item) => item.id)).size === items.length),
    salaryChanges: z.array(salaryChange)
      .refine((items) => new Set(items.map((item) => item.date)).size === items.length),
    vacations: z.array(vacation)
      .refine((items) => new Set(items.map((item) => item.id)).size === items.length)
      .default([]),
  }),
})

export function serializeBackup(data: BackupData): string {
  return JSON.stringify({ format: 'mandatory-payments', version: 1, ...data }, null, 2)
}

export function parseBackup(text: string): BackupData {
  const { payments, salarySettings } = backupSchema.parse(JSON.parse(text.replace(/^\uFEFF/, '')))
  salarySettings.salaryChanges.sort((a, b) => a.date.localeCompare(b.date))
  salarySettings.vacations.sort((a, b) => a.startDate.localeCompare(b.startDate))
  return { payments, salarySettings }
}

export function readStoredData(): (PaymentsState & { salarySettings?: Partial<SalarySettings> }) | null {
  try {
    const raw = localStorage.getItem(PAYMENTS_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

// Сохраняем обе части одной записью и сохраняем прежний формат полей платежей.
export function persistBackupData({ payments, salarySettings }: BackupData) {
  localStorage.setItem(PAYMENTS_STORAGE_KEY, JSON.stringify({ ...payments, salarySettings }))
}
