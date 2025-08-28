"use client"

import { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import { Brain, TrendingUp, AlertTriangle, Target, Loader2, RefreshCw, Calendar } from "lucide-react"
import { toast } from "sonner"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"

interface Customer {
  customer_id: number
  name: string
  contact: string
}

interface Forecast {
  customer_id: number
  equipment_type: string
  forecast_month: string
  predicted_rentals: number
}

interface UsageAlert {
  rental_id: number
  equipment_id: number
  customer_id: number
  equipment_type: string
  engine_hours_per_day: number
  idle_hours_per_day: number
  operating_days: number
  utilization_rate: number
  status: string
}

interface MLStats {
  rental_stats: {
    total_rentals: number
    unique_customers: number
    unique_equipment: number
    avg_operating_days: number
  }
  equipment_stats: {
    total_equipment: number
    available_equipment: number
    rented_equipment: number
    maintenance_equipment: number
  }
}

export default function MLPage() {
  const [loading, setLoading] = useState(true)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [forecasts, setForecasts] = useState<Forecast[]>([])
  const [usageAlerts, setUsageAlerts] = useState<UsageAlert[]>([])
  const [mlStats, setMlStats] = useState<MLStats | null>(null)
  const [selectedCustomer, setSelectedCustomer] = useState<number>(2)
  const [forecastMonths, setForecastMonths] = useState<number>(3)
  const [forecastLoading, setForecastLoading] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [customersRes, alertsRes, statsRes] = await Promise.all([
        fetch(`${API_URL}/customers/`),
        fetch(`${API_URL}/ml/usage-alerts`),
        fetch(`${API_URL}/ml/stats`)
      ])

      if (customersRes.ok) {
        const customersData = await customersRes.json()
        setCustomers(customersData)
      }

      if (alertsRes.ok) {
        const alertsData = await alertsRes.json()
        setUsageAlerts(alertsData.alerts || [])
      }

      if (statsRes.ok) {
        const statsData = await statsRes.json()
        setMlStats(statsData)
      }
    } catch (error) {
      console.error("Error loading ML data:", error)
      toast.error("Failed to load ML data")
    } finally {
      setLoading(false)
    }
  }

  const loadForecast = async () => {
    try {
      setForecastLoading(true)
      const response = await fetch(`${API_URL}/ml/forecast/${selectedCustomer}?months_ahead=${forecastMonths}`)
      if (response.ok) {
        const data = await response.json()
        setForecasts(data.forecasts || [])
        toast.success(`Forecast generated for ${customers.find(c => c.customer_id === selectedCustomer)?.name}`)
      } else {
        toast.error("Failed to generate forecast")
      }
    } catch (error) {
      console.error("Error generating forecast:", error)
      toast.error("Failed to generate forecast")
    } finally {
      setForecastLoading(false)
    }
  }

  const getRandomColor = () => {
    const colors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#84cc16', '#f97316']
    return colors[Math.floor(Math.random() * colors.length)]
  }

  // Process forecast data for charts
  const processForecastData = () => {
    if (!forecasts.length) return { monthlyData: [], equipmentData: [] }

    // Group by month
    const monthlyData = forecasts.reduce((acc, forecast) => {
      if (!acc[forecast.forecast_month]) {
        acc[forecast.forecast_month] = { month: forecast.forecast_month, total: 0 }
      }
      acc[forecast.forecast_month].total += forecast.predicted_rentals
      return acc
    }, {} as Record<string, any>)

    // Group by equipment type
    const equipmentData = forecasts.reduce((acc, forecast) => {
      if (!acc[forecast.equipment_type]) {
        acc[forecast.equipment_type] = { name: forecast.equipment_type, value: 0, color: getRandomColor() }
      }
      acc[forecast.equipment_type].value += forecast.predicted_rentals
      return acc
    }, {} as Record<string, any>)

    return {
      monthlyData: Object.values(monthlyData),
      equipmentData: Object.values(equipmentData)
    }
  }

  const { monthlyData, equipmentData } = processForecastData()

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading AI insights...</span>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground font-[family-name:var(--font-playfair-display)]">
              🤖 AI Insights
            </h1>
            <p className="text-muted-foreground">Machine learning powered analytics and predictions.</p>
          </div>
          <Button onClick={loadData} variant="outline">
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh Data
          </Button>
        </div>

        {/* ML Stats Cards */}
        {mlStats && (
          <div className="grid gap-4 md:grid-cols-4">
            <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-blue-800">Total Rentals</CardTitle>
                <TrendingUp className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-900">{mlStats.rental_stats.total_rentals}</div>
                <p className="text-xs text-blue-700">
                  {mlStats.rental_stats.unique_customers} customers
                </p>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-r from-green-50 to-green-100 border-green-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-green-800">Equipment Fleet</CardTitle>
                <Target className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-900">{mlStats.equipment_stats.total_equipment}</div>
                <p className="text-xs text-green-700">
                  {mlStats.equipment_stats.rented_equipment} rented
                </p>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-r from-purple-50 to-purple-100 border-purple-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-purple-800">Avg Operating Days</CardTitle>
                <Calendar className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-purple-900">
                  {mlStats.rental_stats.avg_operating_days.toFixed(1)}
                </div>
                <p className="text-xs text-purple-700">
                  Per rental
                </p>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-r from-orange-50 to-orange-100 border-orange-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-orange-800">Active Alerts</CardTitle>
                <AlertTriangle className="h-4 w-4 text-orange-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-900">{usageAlerts.length}</div>
                <p className="text-xs text-orange-700">
                  Usage monitoring
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Demand Forecasting Section */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-card-foreground font-[family-name:var(--font-playfair-display)] flex items-center">
              <Brain className="mr-2 h-5 w-5" />
              Demand Forecasting
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Controls */}
              <div className="flex flex-wrap gap-4 items-center">
                <div className="flex items-center space-x-2">
                  <label className="text-sm font-medium">Customer:</label>
                  <select 
                    value={selectedCustomer} 
                    onChange={(e) => setSelectedCustomer(Number(e.target.value))}
                    className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    {customers.map((customer) => (
                      <option key={customer.customer_id} value={customer.customer_id}>
                        {customer.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center space-x-2">
                  <label className="text-sm font-medium">Forecast Period:</label>
                  <select 
                    value={forecastMonths} 
                    onChange={(e) => setForecastMonths(Number(e.target.value))}
                    className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <option value={1}>1 Month</option>
                    <option value={2}>2 Months</option>
                    <option value={3}>3 Months</option>
                    <option value={6}>6 Months</option>
                  </select>
                </div>
                <Button 
                  onClick={loadForecast} 
                  disabled={forecastLoading}
                  className="bg-primary hover:bg-primary/90"
                >
                  {forecastLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Target className="mr-2 h-4 w-4" />
                  )}
                  Generate Forecast
                </Button>
              </div>

              {/* Forecast Results */}
              {forecasts.length > 0 && (
                <div className="grid gap-6 lg:grid-cols-2">
                  {/* Monthly Trend Chart */}
                  <Card className="bg-muted/50">
                    <CardHeader>
                      <CardTitle className="text-sm">Monthly Forecast Trend</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={monthlyData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="month" />
                          <YAxis />
                          <Tooltip />
                          <Line type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={2} />
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>

                  {/* Equipment Distribution */}
                  <Card className="bg-muted/50">
                    <CardHeader>
                      <CardTitle className="text-sm">Equipment Type Distribution</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                          <Pie 
                            data={equipmentData} 
                            cx="50%" 
                            cy="50%" 
                            outerRadius={80} 
                            dataKey="value"
                          >
                            {equipmentData.map((entry: any, index: number) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </div>
              )}

                             {/* Detailed Forecast Table */}
               {forecasts.length > 0 && (
                 <Card className="bg-muted/50">
                   <CardHeader>
                     <CardTitle className="text-sm">Detailed Forecast</CardTitle>
                   </CardHeader>
                   <CardContent>
                     <div className="overflow-x-auto">
                       <table className="w-full text-sm">
                         <thead>
                           <tr className="border-b bg-muted/30">
                             <th className="text-left p-2 font-semibold">Equipment Type</th>
                             <th className="text-left p-2 font-semibold">Month</th>
                             <th className="text-right p-2 font-semibold">Predicted Rentals</th>
                           </tr>
                         </thead>
                         <tbody>
                           {forecasts.map((forecast, index) => {
                             // Group forecasts by month to apply alternating colors
                             const monthIndex = forecasts.findIndex(f => f.forecast_month === forecast.forecast_month)
                             const isEvenMonth = monthIndex % 2 === 0
                             
                             return (
                               <tr 
                                 key={index} 
                                 className={`border-b hover:bg-muted/50 ${
                                   isEvenMonth ? 'bg-blue-50/30' : 'bg-green-50/30'
                                 }`}
                               >
                                 <td className="p-2 font-medium">{forecast.equipment_type}</td>
                                 <td className="p-2 text-muted-foreground font-semibold">{forecast.forecast_month}</td>
                                 <td className="p-2 text-right font-bold text-primary">
                                   {forecast.predicted_rentals.toFixed(1)}
                                 </td>
                               </tr>
                             )
                           })}
                         </tbody>
                       </table>
                     </div>
                   </CardContent>
                 </Card>
               )}
            </div>
          </CardContent>
        </Card>

        {/* Usage Alerts Section */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-card-foreground font-[family-name:var(--font-playfair-display)] flex items-center">
              <AlertTriangle className="mr-2 h-5 w-5" />
              Equipment Usage Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <p className="text-sm text-muted-foreground">
                  Monitoring equipment utilization to prevent overuse and identify underutilized assets
                </p>
                                 <div className="flex gap-2">
                   <Badge variant="destructive">Overused (&gt;80%)</Badge>
                   <Badge variant="secondary">Underused (&lt;30%)</Badge>
                 </div>
              </div>

              {usageAlerts.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {usageAlerts.map((alert, index) => (
                    <Card 
                      key={index} 
                      className={`border-2 ${
                        alert.status === 'Overused' 
                          ? 'border-red-200 bg-red-50' 
                          : 'border-yellow-200 bg-yellow-50'
                      }`}
                    >
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div className="font-semibold">{alert.equipment_type}</div>
                          <Badge 
                            variant={alert.status === 'Overused' ? 'destructive' : 'secondary'}
                            className="text-xs"
                          >
                            {alert.status}
                          </Badge>
                        </div>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Customer:</span>
                            <span>#{alert.customer_id}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Operating Days:</span>
                            <span>{alert.operating_days}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Engine Hours:</span>
                            <span>{alert.engine_hours_per_day}h/day</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Utilization:</span>
                            <span className="font-bold">
                              {(alert.utilization_rate * 100).toFixed(1)}%
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <AlertTriangle className="mx-auto h-12 w-12 mb-4 opacity-50" />
                  <p>No usage alerts detected</p>
                  <p className="text-sm">All equipment is operating within normal parameters</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
