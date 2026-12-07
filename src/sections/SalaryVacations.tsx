import { useState, type FormEvent } from 'react'
import { ChevronDown, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatDate, formatMoney } from '@/lib/format'
import type { SalaryVacation } from '@/lib/salary'

interface SalaryVacationsProps {
  vacations: SalaryVacation[]
  onSave: (vacation: SalaryVacation) => void
  onRemove: (id: string) => void
}

const emptyDraft = { id: '', startDate: '', endDate: '', payoutDate: '', amount: '' }

export function SalaryVacations({ vacations, onSave, onRemove }: SalaryVacationsProps) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(emptyDraft)
  const [error, setError] = useState('')

  function edit(vacation: SalaryVacation) {
    setDraft({
      id: vacation.id,
      startDate: vacation.startDate,
      endDate: vacation.endDate,
      payoutDate: vacation.payout?.date ?? '',
      amount: vacation.payout ? String(vacation.payout.gross) : '',
    })
    setError('')
    setOpen(true)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { id, startDate, endDate, payoutDate, amount } = draft
    if (startDate > endDate) {
      setError('Конец отпуска должен быть в день начала или позже.')
      return
    }
    if (vacations.some((vacation) => vacation.id !== id && vacation.startDate <= endDate && startDate <= vacation.endDate)) {
      setError('Этот период пересекается с добавленным отпуском.')
      return
    }

    const normalized = amount.trim().replace(',', '.')
    let payout: SalaryVacation['payout']
    if (normalized || payoutDate) {
      const cents = Math.round(Number(normalized) * 100)
      if (!payoutDate || !/^\d+(?:\.\d{1,2})?$/.test(normalized) || !Number.isSafeInteger(cents) || cents <= 0) {
        setError('Укажите дату выплаты и сумму отпускных больше нуля или оставьте оба поля пустыми.')
        return
      }
      payout = { date: payoutDate, gross: cents / 100 }
    }

    onSave({ id: id || (crypto.randomUUID?.() ?? `leave-${Date.now()}-${Math.random()}`), startDate, endDate, payout })
    setDraft(emptyDraft)
    setError('')
    setOpen(false)
  }

  return (
    <section aria-labelledby="salary-vacations-heading" className="min-w-0 rounded-2xl border bg-card p-5 shadow-sm">
      <Collapsible open={open} onOpenChange={setOpen}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="salary-vacations-heading" className="font-medium">Отпуска</h2>
          <CollapsibleTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="group">
              {draft.id ? 'Изменить отпуск' : 'Добавить отпуск'}
              <ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" />
            </Button>
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent>
          <form onSubmit={submit} className="mt-3 grid gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid min-w-0 gap-2">
                <Label htmlFor="vacation-start">Начало отпуска</Label>
                <Input id="vacation-start" type="date" min="1900-01-01" max="9999-12-31" required value={draft.startDate} onChange={(event) => setDraft({ ...draft, startDate: event.target.value })} />
              </div>
              <div className="grid min-w-0 gap-2">
                <Label htmlFor="vacation-end">Конец отпуска</Label>
                <Input id="vacation-end" type="date" min="1900-01-01" max="9999-12-31" required value={draft.endDate} onChange={(event) => setDraft({ ...draft, endDate: event.target.value })} />
              </div>
            </div>
            <fieldset className="grid min-w-0 gap-3 border-t pt-3 sm:grid-cols-2">
              <legend className="pr-2 text-xs text-muted-foreground">Отпускные, если сумма и дата известны</legend>
              <div className="grid min-w-0 gap-2">
                <Label htmlFor="vacation-amount">Отпускные до НДФЛ, ₽</Label>
                <Input id="vacation-amount" inputMode="decimal" value={draft.amount} onChange={(event) => setDraft({ ...draft, amount: event.target.value })} />
              </div>
              <div className="grid min-w-0 gap-2">
                <Label htmlFor="vacation-payout">Дата выплаты отпускных</Label>
                <Input id="vacation-payout" type="date" min="1900-01-01" max="9999-12-31" value={draft.payoutDate} onChange={(event) => setDraft({ ...draft, payoutDate: event.target.value })} />
              </div>
            </fieldset>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <Button type="submit">Сохранить отпуск</Button>
              <Button type="button" variant="ghost" onClick={() => { setOpen(false); setDraft(emptyDraft); setError('') }}>Отмена</Button>
            </div>
          </form>
        </CollapsibleContent>
      </Collapsible>

      {vacations.length > 0 && (
        <ul className="mt-4 grid gap-3 border-t pt-4 text-sm">
          {vacations.map((vacation) => {
            const start = formatDate(`${vacation.startDate}T00:00:00`)
            const end = formatDate(`${vacation.endDate}T00:00:00`)
            return (
              <li key={vacation.id} className="flex items-start justify-between gap-2">
                <div className="min-w-0 [overflow-wrap:anywhere]">
                  <p className="font-medium">{start} — {end}</p>
                  {vacation.payout && (
                    <p className="text-xs text-muted-foreground">
                      Отпускные {formatMoney(vacation.payout.gross)} до НДФЛ · {formatDate(`${vacation.payout.date}T00:00:00`)}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0">
                  <Button type="button" variant="ghost" size="icon" aria-label={`Редактировать отпуск с ${start}`} onClick={() => edit(vacation)}>
                    <Pencil className="size-4 text-muted-foreground" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" aria-label={`Удалить отпуск с ${start}`} onClick={() => {
                    if (draft.id === vacation.id) {
                      setDraft(emptyDraft)
                      setError('')
                      setOpen(false)
                    }
                    onRemove(vacation.id)
                  }}>
                    <Trash2 className="size-4 text-muted-foreground" />
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
