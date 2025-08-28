"use client"

import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { BarChart3, Calendar, Truck, Users, Wrench, AlertTriangle, CheckCircle } from "lucide-react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"

// API base URL
const API_URL = "http://localhost:8000"

// Interfaces
interface Equipment {
  equipment_id: number
  type: string
  status: string
}

interface Customer {
  customer_id: number
  name: string
  contact: string
}

interface Rental {
  rental_id: number
  equipment_id: number
  site_id: number
  customer_id: number
  check_out_date: string
  check_in_date: string | null
  engine_hours_per_day: number | null
  idle_hours_per_day: number | null
  operating_days: number | null
  last_operator_id: number | null
}

// API functions
const fetchEquipment = async (): Promise<Equipment[]> => {
  try {
    console.log('Dashboard: Fetching equipment from:', `${API_URL}/equipment/`)
    const response = await fetch(`${API_URL}/equipment/`)
    console.log('Dashboard: Response status:', response.status)
    
    if (!response.ok) {
      const errorText = await response.text()
      console.error('Dashboard: Response error:', errorText)
      throw new Error(`Failed to fetch equipment: ${response.status} ${errorText}`)
    }
    
    const data = await response.json()
    console.log('Dashboard: Fetched equipment data:', data)
    return data
  } catch (error) {
    console.error('Dashboard: Error fetching equipment:', error)
    return []
  }
}

const fetchCustomers = async (): Promise<Customer[]> => {
  try {
    const response = await fetch(`${API_URL}/customers`)
    if (!response.ok) throw new Error('Failed to fetch customers')
    return await response.json()
  } catch (error) {
    console.error('Error fetching customers:', error)
    return []
  }
}

const fetchActiveRentals = async (): Promise<Rental[]> => {
  try {
    const response = await fetch(`${API_URL}/rentals/active`)
    if (!response.ok) throw new Error('Failed to fetch active rentals')
    return await response.json()
  } catch (error) {
    console.error('Error fetching active rentals:', error)
    return []
  }
}

export default function Dashboard() {
  const router = useRouter()
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [activeRentals, setActiveRentals] = useState<Rental[]>([])
  const [loading, setLoading] = useState(true)

  // Load data on component mount
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    const [equipmentData, customersData, activeRentalsData] = await Promise.all([
      fetchEquipment(),
      fetchCustomers(),
      fetchActiveRentals()
    ])
    
    setEquipment(equipmentData)
    setCustomers(customersData)
    setActiveRentals(activeRentalsData)
    setLoading(false)
  }

  // Calculate stats
  const totalEquipment = equipment.length
  const availableEquipment = equipment.filter(e => e.status === 'available').length
  const rentedEquipment = equipment.filter(e => e.status === 'rented').length
  const maintenanceEquipment = equipment.filter(e => e.status === 'maintenance').length
  const totalCustomers = customers.length
  const activeRentalsCount = activeRentals.length

  const stats = [
    {
      title: "Total Equipment",
      value: totalEquipment.toString(),
      change: `${availableEquipment} available`,
      icon: Truck,
      color: "text-chart-1",
    },
    {
      title: "Active Rentals",
      value: activeRentalsCount.toString(),
      change: `${rentedEquipment} equipment rented`,
      icon: Calendar,
      color: "text-chart-2",
    },
    {
      title: "Total Customers",
      value: totalCustomers.toString(),
      change: "registered customers",
      icon: Users,
      color: "text-chart-3",
    },
    {
      title: "In Maintenance",
      value: maintenanceEquipment.toString(),
      change: "equipment under maintenance",
      icon: Wrench,
      color: "text-chart-4",
    },
  ]

  const recentActivity = activeRentals.slice(0, 3).map((rental, index) => ({
    id: rental.rental_id,
    type: "rental_start",
    equipment: `Equipment ${rental.equipment_id}`,
    customer: `Customer ${rental.customer_id}`,
    time: `${index + 1} day${index > 0 ? 's' : ''} ago`,
    status: "active",
  }))

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground font-[family-name:var(--font-playfair-display)]">
              Dashboard
            </h1>
            <p className="text-muted-foreground">Welcome back! Here's what's happening with your equipment.</p>
          </div>
          <Button 
            className="bg-primary hover:bg-primary/90"
            onClick={() => router.push('/rentals')}
          >
            <Calendar className="mr-2 h-4 w-4" />
            New Rental
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <Card key={stat.title} className="bg-card border-border">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-card-foreground">{stat.title}</CardTitle>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-card-foreground">{stat.value}</div>
                <p className="text-xs text-muted-foreground">{stat.change}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Main Content Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
          {/* Recent Activity */}
          <Card className="col-span-4 bg-card border-border">
            <CardHeader>
              <CardTitle className="text-card-foreground font-[family-name:var(--font-playfair-display)]">
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8">Loading activity...</div>
              ) : recentActivity.length > 0 ? (
                <div className="space-y-4">
                  {recentActivity.map((activity) => (
                    <div key={activity.id} className="flex items-center space-x-4">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                        <Calendar className="h-4 w-4 text-primary" />
                      </div>
                      <div className="flex-1 space-y-1">
                        <p className="text-sm font-medium text-card-foreground">
                          {activity.equipment} rented to {activity.customer}
                        </p>
                        <p className="text-xs text-muted-foreground">{activity.time}</p>
                      </div>
                      <Badge className="bg-primary text-primary-foreground">{activity.status}</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No recent activity
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="col-span-3 bg-card border-border">
            <CardHeader>
              <CardTitle className="text-card-foreground font-[family-name:var(--font-playfair-display)]">
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => router.push('/equipment')}
                >
                  <Truck className="mr-2 h-4 w-4" />
                  Manage Equipment
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => router.push('/rentals')}
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  View Rentals
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => router.push('/customers')}
                >
                  <Users className="mr-2 h-4 w-4" />
                  Manage Customers
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => router.push('/analytics')}
                >
                  <BarChart3 className="mr-2 h-4 w-4" />
                  View Analytics
                </Button>
              </div>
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
            {loading ? (
              <div className="text-center py-8">Loading equipment status...</div>
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                <div className="flex items-center space-x-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                    <CheckCircle className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-card-foreground">Available</p>
                    <p className="text-2xl font-bold text-card-foreground">{availableEquipment}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                    <Calendar className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-card-foreground">Rented</p>
                    <p className="text-2xl font-bold text-card-foreground">{rentedEquipment}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-100">
                    <Wrench className="h-6 w-6 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-card-foreground">Maintenance</p>
                    <p className="text-2xl font-bold text-card-foreground">{maintenanceEquipment}</p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
