import { expect, test, type Page } from '@playwright/test'

const shots = process.env.SCREENSHOTS === '1'
const shot = async (page: Page, name: string) => {
  if (shots) await page.screenshot({ path: `../docs/screenshots/${name}.png` })
}

const loginAs = async (page: Page, role: 'администратор' | 'менеджер') => {
  await page.goto('/login')
  await page.getByRole('button', { name: `Войти как ${role}` }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Сводка', exact: true })).toBeVisible()
}

test('админ: сводка → заказы → карточка клиента', async ({ page }) => {
  await loginAs(page, 'администратор')
  await expect(page.getByText('Вся студия')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Менеджеры', exact: true })).toBeVisible()
  await expect(page.locator('.recharts-bar-rectangle').first()).toBeVisible()
  await shot(page, 'dashboard')

  await page.getByRole('link', { name: 'Заказы', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Заказы', exact: true })).toBeVisible()
  const firstClient = page.locator('table a[href^="/clients/"]').first()
  await expect(firstClient).toBeVisible()
  await shot(page, 'orders')

  const clientName = (await firstClient.innerText()).trim()
  await firstClient.click()
  await expect(page).toHaveURL(/\/clients\/\d+$/)
  await expect(page.getByRole('heading', { level: 1, name: clientName })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: /Заказы/ })).toBeVisible()
  await shot(page, 'client')

  // Прямая ссылка на страницу открывается и после перезагрузки (rewrites на Vercel)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: clientName })).toBeVisible()
})

test('менеджер видит только свои цифры', async ({ page }) => {
  await loginAs(page, 'менеджер')
  await expect(page.getByText('Ваши клиенты и заказы')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Менеджеры', exact: true })).toHaveCount(0)
})
