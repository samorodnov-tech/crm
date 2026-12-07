import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatMonth } from '../lib/format'

interface Props {
  data: { month: string; value: number }[]
  color: string
  format: (value: number) => string
  formatAxis: (value: number) => string
  title: string
  height?: number
}

/**
 * Столбцы по месяцам. Одна серия — легенда не нужна, заголовок графика говорит, что на нём.
 * Подписан только самый высокий столбец, остальное — по наведению и в таблице под графиком.
 */
export function MonthlyChart({ data, color, format, formatAxis, title, height = 240 }: Props) {
  const max = Math.max(...data.map((d) => d.value))
  return (
    <figure>
      <div style={{ height }} role="img" aria-label={`${title} по месяцам`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 24, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--color-line)" />
            <XAxis
              dataKey="month"
              tickFormatter={(m: string) => formatMonth(m)}
              tickLine={false}
              axisLine={{ stroke: 'var(--color-line)' }}
              tick={{ fill: 'var(--color-muted)', fontSize: 13 }}
            />
            <YAxis
              tickFormatter={formatAxis}
              tickLine={false}
              axisLine={false}
              width={64}
              allowDecimals={false}
              tick={{ fill: 'var(--color-muted)', fontSize: 13 }}
            />
            <Tooltip
              cursor={{ fill: 'var(--color-paper)' }}
              content={({ active, payload }) =>
                active && payload?.length ? (
                  <div className="rounded-lg border border-line bg-white px-3 py-2 text-sm shadow-sm">
                    <p className="text-muted">{formatMonth(payload[0].payload.month, true)}</p>
                    <p className="font-semibold tabular-nums">{format(Number(payload[0].value))}</p>
                  </div>
                ) : null
              }
            />
            <Bar
              dataKey="value"
              fill={color}
              radius={[4, 4, 0, 0]}
              maxBarSize={24}
              isAnimationActive={false}
            >
              <LabelList
                dataKey="value"
                position="top"
                content={({ x, y, width, value }) =>
                  Number(value) === max && max > 0 ? (
                    <text
                      x={Number(x) + Number(width) / 2}
                      y={Number(y) - 8}
                      textAnchor="middle"
                      fill="var(--color-ink)"
                      fontSize={13}
                      fontWeight={600}
                    >
                      {formatAxis(Number(value))}
                    </text>
                  ) : null
                }
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted hover:text-ink">Показать таблицей</summary>
        <table className="mt-2 w-full max-w-sm">
          <tbody>
            {data.map((d) => (
              <tr key={d.month} className="border-b border-line last:border-0">
                <td className="py-1.5">{formatMonth(d.month, true)}</td>
                <td className="py-1.5 text-right tabular-nums">{format(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}
