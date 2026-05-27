import { useState, useMemo } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'

const HOURS_PER_MONTH = 730
const SECONDS_PER_MONTH = HOURS_PER_MONTH * 3600

function calcALB(tps: number, payloadKb: number): number {
  const payloadGbPerHour = (tps * payloadKb * 3600) / (1024 * 1024)
  const lcu = Math.max(tps / 1000, payloadGbPerHour)
  return HOURS_PER_MONTH * (0.0225 + 0.008 * lcu)
}

function calcRestApi(tps: number): number {
  const requestsPerMonth = tps * SECONDS_PER_MONTH
  return requestsPerMonth * (3.5 / 1_000_000)
}

function calcHttpApi(tps: number): number {
  const requestsPerMonth = tps * SECONDS_PER_MONTH
  return requestsPerMonth * (1.0 / 1_000_000)
}

function findCrossover(payloadKb: number, calcApiGw: (tps: number) => number): number | null {
  for (let tps = 1; tps <= 1000; tps++) {
    if (calcALB(tps, payloadKb) <= calcApiGw(tps)) {
      return tps
    }
  }
  return null
}

const PAYLOAD_PRESETS = [
  { label: 'Normal Request', kb: 1 },
  { label: 'Picture', kb: 500 },
  { label: 'Large Document', kb: 5000 },
] as const

export default function ApiGatewayVsAlb() {
  const [tps, setTps] = useState(100)
  const [selectedPreset, setSelectedPreset] = useState(0)
  const payloadKb = PAYLOAD_PRESETS[selectedPreset].kb

  const chartData = useMemo(() => {
    const points: Array<{ tps: number; ALB: number; 'REST API': number; 'HTTP API': number }> = []
    const step = Math.max(1, Math.floor(tps / 50))
    for (let t = 1; t <= tps; t += step) {
      points.push({
        tps: t,
        ALB: Math.round(calcALB(t, payloadKb) * 100) / 100,
        'REST API': Math.round(calcRestApi(t) * 100) / 100,
        'HTTP API': Math.round(calcHttpApi(t) * 100) / 100,
      })
    }
    // Always include the max point
    if (points.length === 0 || points[points.length - 1].tps !== tps) {
      points.push({
        tps,
        ALB: Math.round(calcALB(tps, payloadKb) * 100) / 100,
        'REST API': Math.round(calcRestApi(tps) * 100) / 100,
        'HTTP API': Math.round(calcHttpApi(tps) * 100) / 100,
      })
    }
    return points
  }, [tps, payloadKb])

  const crossoverRest = useMemo(() => findCrossover(payloadKb, calcRestApi), [payloadKb])
  const crossoverHttp = useMemo(() => findCrossover(payloadKb, calcHttpApi), [payloadKb])

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Explanation */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-2xl font-bold mb-3">API Gateway vs Application Load Balancer</h2>
        <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
          <strong>ALB</strong> is a Layer 7 load balancer charged hourly plus LCU usage. It excels at
          high-throughput HTTP routing but lacks native API management features.{' '}
          <strong>API Gateway</strong> provides request validation, throttling, auth, and
          transformation but charges per-request. REST API ($3.50/million) includes more features
          than HTTP API ($1.00/million) which is optimized for low-latency proxy use cases.
        </p>
      </div>

      {/* Controls */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 grid gap-6 md:grid-cols-2">
        <div>
          <label className="block text-sm font-medium mb-2">
            Max TPS: <span className="text-blue-600 dark:text-blue-400 font-bold">{tps}</span>
          </label>
          <input
            type="range"
            min={1}
            max={1000}
            value={tps}
            onChange={(e) => setTps(Number(e.target.value))}
            className="w-full h-2 bg-gray-200 dark:bg-gray-600 rounded-lg appearance-none cursor-pointer accent-blue-600"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>1</span>
            <span>1,000</span>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">
            Payload Size:{' '}
            <span className="text-blue-600 dark:text-blue-400 font-bold">
              {PAYLOAD_PRESETS[selectedPreset].label} ({payloadKb >= 1000 ? `${(payloadKb / 1000).toFixed(0)} MB` : `${payloadKb} KB`})
            </span>
          </label>
          <div className="flex gap-2">
            {PAYLOAD_PRESETS.map((preset, idx) => (
              <button
                key={preset.label}
                onClick={() => setSelectedPreset(idx)}
                className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  selectedPreset === idx
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:border-blue-400'
                }`}
              >
                <div>{preset.label}</div>
                <div className="text-xs opacity-75 mt-0.5">
                  {preset.kb >= 1000 ? `${(preset.kb / 1000).toFixed(0)} MB` : `${preset.kb} KB`}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold mb-4">Monthly Cost vs TPS</h3>
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
            <XAxis
              dataKey="tps"
              label={{ value: 'TPS', position: 'insideBottom', offset: -5 }}
              stroke="#6b7280"
            />
            <YAxis
              label={{ value: 'Monthly Cost ($)', angle: -90, position: 'insideLeft' }}
              stroke="#6b7280"
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--color-gray-800, #1f2937)',
                border: '1px solid #374151',
                borderRadius: '0.5rem',
                color: '#f3f4f6',
              }}
              formatter={(value) => `$${Number(value).toFixed(2)}`}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="ALB"
              stroke="#10b981"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="REST API"
              stroke="#f59e0b"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="HTTP API"
              stroke="#6366f1"
              strokeWidth={2}
              dot={false}
            />
            {crossoverRest && crossoverRest <= tps && (
              <ReferenceLine
                x={crossoverRest}
                stroke="#f59e0b"
                strokeDasharray="5 5"
                label={{
                  value: `ALB < REST @ ${crossoverRest} TPS`,
                  position: 'top',
                  fill: '#f59e0b',
                  fontSize: 11,
                }}
              />
            )}
            {crossoverHttp && crossoverHttp <= tps && (
              <ReferenceLine
                x={crossoverHttp}
                stroke="#6366f1"
                strokeDasharray="5 5"
                label={{
                  value: `ALB < HTTP @ ${crossoverHttp} TPS`,
                  position: 'insideTopRight',
                  fill: '#6366f1',
                  fontSize: 11,
                }}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Cost Summary */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold mb-3">Cost at {tps} TPS</h3>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800">
            <div className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">ALB</div>
            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
              ${calcALB(tps, payloadKb).toFixed(2)}/mo
            </div>
          </div>
          <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800">
            <div className="text-sm text-amber-600 dark:text-amber-400 font-medium">REST API</div>
            <div className="text-2xl font-bold text-amber-700 dark:text-amber-300">
              ${calcRestApi(tps).toFixed(2)}/mo
            </div>
          </div>
          <div className="p-4 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-800">
            <div className="text-sm text-indigo-600 dark:text-indigo-400 font-medium">HTTP API</div>
            <div className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">
              ${calcHttpApi(tps).toFixed(2)}/mo
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
