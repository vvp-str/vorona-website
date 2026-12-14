import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { database } from '../../app/infrastructure/database.server.ts'
import { setSharedStaffAccount } from '../../app/modules/access/staff.server.ts'

const login = process.argv[2]
if (!login || !process.stdin.isTTY || !process.stdout.isTTY) {
  console.error('Запустите в терминале: npm run admin:set -- ваш-логин')
  process.exitCode = 1
} else {
  const muted = new Writable({ write(_chunk, _encoding, done) { done() } })
  const prompt = createInterface({ input: process.stdin, output: muted, terminal: true, historySize: 0 })
  const pool = database()
  try {
    process.stdout.write('Общий пароль (от 15 символов, ввод скрыт): ')
    const password = await prompt.question('')
    process.stdout.write('\nПовторите пароль: ')
    const repeated = await prompt.question('')
    process.stdout.write('\n')
    if (password !== repeated) throw new Error('Пароли не совпадают')
    await setSharedStaffAccount(login, password, pool)
    console.log('Общий вход настроен. Предыдущие сессии завершены.')
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Не удалось настроить общий вход')
    process.exitCode = 1
  } finally {
    prompt.close()
    await pool.end()
  }
}
