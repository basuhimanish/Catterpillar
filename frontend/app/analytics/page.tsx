"use client"

import { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import { TrendingUp, Download, Calendar, Loader2 } from "lucide-react"
import { toast } from "sonner"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"

interface Equipment {
  equipment_id: number
  type: string
  status: string
}

interface Rental {
  rental_id: number
  equipment_id: number
  customer_id: number
  site_id: number
  check_out_date: string
  check_in_date: string | null
  engine_hours_per_day: number
  idle_hours_per_day: number
  operating_days: number
}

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

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true)
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [rentals, setRentals] = useState<Rental[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [forecasts, setForecasts] = useState<Forecast[]>([])
  const [usageAlerts, setUsageAlerts] = useState<UsageAlert[]>([])
  const [selectedCustomer, setSelectedCustomer] = useState<number>(2)
  const [forecastMonths, setForecastMonths] = useState<number>(3)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [equipmentRes, rentalsRes, customersRes, usageAlertsRes] = await Promise.all([
        fetch(`${API_URL}/equipment/`),
        fetch(`${API_URL}/rentals/`),
        fetch(`${API_URL}/customers/`),
        fetch(`${API_URL}/ml/usage-alerts`)
      ])

      if (equipmentRes.ok) {
        const equipmentData = await equipmentRes.json()
        setEquipment(equipmentData)
      }

      if (rentalsRes.ok) {
        const rentalsData = await rentalsRes.json()
        setRentals(rentalsData)
      }

      if (customersRes.ok) {
        const customersData = await customersRes.json()
        setCustomers(customersData)
      }

      if (usageAlertsRes.ok) {
        const alertsData = await usageAlertsRes.json()
        setUsageAlerts(alertsData.alerts || [])
      }
    } catch (error) {
      console.error("Error loading analytics data:", error)
      toast.error("Failed to load analytics data")
    } finally {
      setLoading(false)
    }
  }

  const loadForecast = async () => {
    try {
      const response = await fetch(`${API_URL}/ml/forecast/${selectedCustomer}?months_ahead=${forecastMonths}`)
      if (response.ok) {
        const data = await response.json()
        setForecasts(data.forecasts || [])
        toast.success(`Forecast loaded for Customer ${selectedCustomer}`)
      } else {
        toast.error("Failed to load forecast")
      }
    } catch (error) {
      console.error("Error loading forecast:", error)
      toast.error("Failed to load forecast")
    }
  }

  // Calculate analytics from real data
  const calculateAnalytics = () => {
    const totalEquipment = equipment.length
    const rentedEquipment = equipment.filter(e => e.status === 'rented').length
    const availableEquipment = equipment.filter(e => e.status === 'available').length
    const maintenanceEquipment = equipment.filter(e => e.status === 'maintenance').length

    const utilizationRate = totalEquipment > 0 ? Math.round((rentedEquipment / totalEquipment) * 100) : 0

    // Calculate average rental duration
    const completedRentals = rentals.filter(r => r.check_in_date)
    const avgRentalDuration = completedRentals.length > 0 
      ? Math.round(completedRentals.reduce((sum, rental) => {
          const checkOut = new Date(rental.check_out_date)
          const checkIn = new Date(rental.check_in_date!)
          const diffTime = Math.abs(checkIn.getTime() - checkOut.getTime())
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
          return sum + diffDays
        }, 0) / completedRentals.length)
      : 0

    // Equipment type distribution
    const equipmentTypes = equipment.reduce((acc, eq) => {
      acc[eq.type] = (acc[eq.type] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const equipmentUtilization = Object.entries(equipmentTypes).map(([name, value]) => ({
      name,
      value,
      color: getRandomColor()
    }))

    // Monthly revenue trend (mock calculation based on rentals)
    const monthlyData = rentals.reduce((acc, rental) => {
      const month = new Date(rental.check_out_date).toLocaleString('default', { month: 'short' })
      if (!acc[month]) {
        acc[month] = { month, revenue: 0, rentals: 0 }
      }
      // Mock revenue calculation: $1000 per rental day
      const duration = rental.operating_days || 1
      acc[month].revenue += duration * 1000
      acc[month].rentals += 1
      return acc
    }, {} as Record<string, any>)

    const revenueData = Object.values(monthlyData)

    return {
      totalEquipment,
      rentedEquipment,
      availableEquipment,
      maintenanceEquipment,
      utilizationRate,
      avgRentalDuration,
      equipmentUtilization,
      revenueData,
      totalCustomers: customers.length,
      totalRentals: rentals.length
    }
  }

  const getRandomColor = () => {
    const colors = ['#a16207', '#ea580c', '#4b5563', '#f97316', '#be123c', '#059669', '#3b82f6', '#8b5cf6']
    return colors[Math.floor(Math.random() * colors.length)]
  }

  const analytics = calculateAnalytics()

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading analytics...</span>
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
              Analytics & Reports
            </h1>
            <p className="text-muted-foreground">Insights into your equipment rental performance.</p>
          </div>
          <div className="flex space-x-2">
            <Button variant="outline">
              <Calendar className="mr-2 h-4 w-4" />
              Date Range
            </Button>
            <Button className="bg-primary hover:bg-primary/90" onClick={loadData}>
              <Download className="mr-2 h-4 w-4" />
              Refresh Data
            </Button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-card-foreground">Total Equipment</CardTitle>
              <TrendingUp className="h-4 w-4 text-chart-1" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-card-foreground">{analytics.totalEquipment}</div>
              <p className="text-xs text-muted-foreground">
                {analytics.rentedEquipment} rented, {analytics.availableEquipment} available
              </p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-card-foreground">Utilization Rate</CardTitle>
              <TrendingUp className="h-4 w-4 text-chart-2" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-card-foreground">{analytics.utilizationRate}%</div>
              <p className="text-xs text-muted-foreground">
                {analytics.rentedEquipment} of {analytics.totalEquipment} equipment in use
              </p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-card-foreground">Avg Rental Duration</CardTitle>
              <TrendingUp className="h-4 w-4 text-chart-3" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-card-foreground">{analytics.avgRentalDuration} days</div>
              <p className="text-xs text-muted-foreground">
                Based on {analytics.totalRentals} total rentals
              </p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-card-foreground">Total Customers</CardTitle>
              <TrendingUp className="h-4 w-4 text-chart-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-card-foreground">{analytics.totalCustomers}</div>
              <p className="text-xs text-muted-foreground">
                Active customer base
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Grid */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Revenue Trend */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-card-foreground font-[family-name:var(--font-playfair-display)]">
                Revenue Trend
              </CardTitle>
            </CardHeader>
            <CardContent>
              {analytics.revenueData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analytics.revenueData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="revenue" fill="#a16207" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-64 text-muted-foreground">
                  No revenue data available
                </div>
              )}
            </CardContent>
          </Card>

          {/* Equipment Utilization */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-card-foreground font-[family-name:var(--font-playfair-display)]">
                Equipment Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              {analytics.equipmentUtilization.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie 
                      data={analytics.equipmentUtilization} 
                      cx="50%" 
                      cy="50%" 
                      outerRadius={100} 
                      dataKey="value"
                    >
                      {analytics.equipmentUtilization.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-64 text-muted-foreground">
                  No equipment data available
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Equipment Status Summary */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-card-foreground font-[family-name:var(--font-playfair-display)]">
              Equipment Status Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{analytics.availableEquipment}</div>
                <div className="text-sm text-muted-foreground">Available</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{analytics.rentedEquipment}</div>
                <div className="text-sm text-muted-foreground">Rented</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{analytics.maintenanceEquipment}</div>
                <div className="text-sm text-muted-foreground">Maintenance</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ML Features Section */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Demand Forecasting */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-card-foreground font-[family-name:var(--font-playfair-display)]">
                🎯 Demand Forecasting
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex gap-2">
                  <select 
                    value={selectedCustomer} 
                    onChange={(e) => setSelectedCustomer(Number(e.target.value))}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {customers.map((customer) => (
                      <option key={customer.customer_id} value={customer.customer_id}>
                        {customer.name}
                      </option>
                    ))}
                  </select>
                  <select 
                    value={forecastMonths} 
                    onChange={(e) => setForecastMonths(Number(e.target.value))}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value={1}>1 Month</option>
                    <option value={2}>2 Months</option>
                    <option value={3}>3 Months</option>
                    <option value={6}>6 Months</option>
                  </select>
                  <Button onClick={loadForecast} className="bg-primary hover:bg-primary/90">
                    Generate Forecast
                  </Button>
                </div>
                
                {forecasts.length > 0 ? (
                  <div className="space-y-2">
                    <h4 className="font-semibold">Predicted Rentals for Customer {selectedCustomer}</h4>
                    <div className="max-h-64 overflow-y-auto">
                      {forecasts.map((forecast, index) => (
                        <div key={index} className="flex justify-between items-center p-2 bg-muted rounded">
                          <div>
                            <span className="font-medium">{forecast.equipment_type}</span>
                            <span className="text-sm text-muted-foreground ml-2">({forecast.forecast_month})</span>
                          </div>
                          <div className="text-lg font-bold text-primary">
                            {forecast.predicted_rentals.toFixed(1)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    Select a customer and generate forecast to see predictions
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Usage Alerts */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-card-foreground font-[family-name:var(--font-playfair-display)]">
                ⚠️ Usage Alerts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">
                    Equipment utilization monitoring
                  </span>
                                   <div className="flex gap-2 text-xs">
                   <span className="px-2 py-1 bg-red-100 text-red-800 rounded">Overused (&gt;80%)</span>
                   <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded">Underused (&lt;30%)</span>
                 </div>
                </div>
                
                {usageAlerts.length > 0 ? (
                  <div className="max-h-64 overflow-y-auto space-y-2">
                    {usageAlerts.slice(0, 10).map((alert, index) => (
                      <div key={index} className={`p-3 rounded border ${
                        alert.status === 'Overused' ? 'border-red-200 bg-red-50' : 'border-yellow-200 bg-yellow-50'
                      }`}>
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="font-medium">{alert.equipment_type}</div>
                            <div className="text-sm text-muted-foreground">
                              Customer {alert.customer_id} • {alert.operating_days} days
                            </div>
                          </div>
                          <div className="text-right">
                            <div className={`font-bold ${
                              alert.status === 'Overused' ? 'text-red-600' : 'text-yellow-600'
                            }`}>
                              {alert.status}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {(alert.utilization_rate * 100).toFixed(1)}% util
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    {usageAlerts.length > 10 && (
                      <div className="text-center text-sm text-muted-foreground">
                        +{usageAlerts.length - 10} more alerts
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    No usage alerts detected
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}
