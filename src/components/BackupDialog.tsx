import { useRef, useState, type ChangeEvent } from 'react'
import { DatabaseBackup, Download, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { parseBackup, serializeBackup, type BackupData } from '@/lib/backup'
import { currentPeriodKey } from '@/lib/format'

interface BackupDialogProps {
  data: BackupData
  onRestore: (data: BackupData) => void
}

export function BackupDialog({ data, onRestore }: BackupDialogProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [reading, setReading] = useState(false)
  const [pending, setPending] = useState<BackupData | null>(null)
  const [error, setError] = useState('')

  function changeOpen(nextOpen: boolean) {
    if (reading) return
    setOpen(nextOpen)
    if (!nextOpen) {
      setPending(null)
      setError('')
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([serializeBackup(data)], { type: 'application/json' }))
    const today = new Date()
    const link = document.createElement('a')
    link.href = url
    link.download = `finance-${currentPeriodKey(today)}-${String(today.getDate()).padStart(2, '0')}.json`
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return

    setReading(true)
    setError('')
    try {
      setPending(parseBackup(await file.text()))
    } catch {
      setError('Файл не удалось прочитать. Проверьте формат резервной копии и выберите JSON, экспортированный из приложения.')
    } finally {
      setReading(false)
    }
  }

  function restore() {
    if (!pending) return
    try {
      onRestore(pending)
      changeOpen(false)
    } catch {
      setError('Сохранить данные в браузере не удалось. Текущие данные сохранены.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="icon" aria-label="Резервная копия" title="Резервная копия" className="ml-auto shrink-0">
          <DatabaseBackup className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{pending ? 'Заменить текущие данные?' : 'Резервная копия'}</DialogTitle>
          <DialogDescription>
            {pending
              ? 'Платежи, история и настройки зарплаты будут заменены данными из файла.'
              : 'Сохраните платежи, историю и настройки зарплаты в файл или восстановите их из JSON.'}
          </DialogDescription>
        </DialogHeader>

        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {pending ? (
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => { setPending(null); setError('') }}>Отмена</Button>
            <Button type="button" onClick={restore}>Заменить данные</Button>
          </DialogFooter>
        ) : (
          <DialogFooter>
            <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={readFile} />
            <Button type="button" variant="outline" disabled={reading} onClick={() => fileInput.current?.click()}>
              <Upload className="size-4" />
              {reading ? 'Читаем файл…' : 'Импортировать JSON'}
            </Button>
            <Button type="button" disabled={reading} onClick={download}>
              <Download className="size-4" />
              Экспортировать JSON
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}
