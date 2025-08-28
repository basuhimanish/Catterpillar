"use client"

import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Calendar, Users, MapPin, Truck, CheckCircle, Clock } from "lucide-react"
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"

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

interface Site {
  site_id: number
  location: string
  customer_id: number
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
const fetchAvailableEquipment = async (): Promise<Equipment[]> => {
  try {
    const response = await fetch(`${API_URL}/equipment/`)
    if (!response.ok) throw new Error('Failed to fetch equipment')
    const equipment = await response.json()
    return equipment.filter((e: Equipment) => e.status === 'available')
  } catch (error) {
    console.error('Error fetching equipment:', error)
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

const fetchSites = async (): Promise<Site[]> => {
  try {
    const response = await fetch(`${API_URL}/sites`)
    if (!response.ok) throw new Error('Failed to fetch sites')
    return await response.json()
  } catch (error) {
    console.error('Error fetching sites:', error)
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

const fetchAllRentals = async (): Promise<Rental[]> => {
  try {
    const response = await fetch(`${API_URL}/rentals/`)
    if (!response.ok) throw new Error('Failed to fetch rentals')
    return await response.json()
  } catch (error) {
    console.error('Error fetching rentals:', error)
    return []
  }
}

const createRental = async (rentalData: any): Promise<Rental | null> => {
  try {
    console.log('Creating rental with data:', rentalData)
    console.log('Sending request to:', `${API_URL}/rentals/`)
    
    const response = await fetch(`${API_URL}/rentals/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(rentalData),
    })
    
    console.log('Response status:', response.status)
    console.log('Response headers:', response.headers)
    
    if (!response.ok) {
      const errorText = await response.text()
      console.error('Response error:', errorText)
      throw new Error(`Failed to create rental: ${response.status} ${errorText}`)
    }
    
    const result = await response.json()
    console.log('Created rental:', result)
    return result
  } catch (error) {
    console.error('Error creating rental:', error)
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      console.error('Network error - backend might not be running or CORS issue')
    }
    return null
  }
}

const updateEquipmentStatus = async (equipmentId: number, status: string): Promise<boolean> => {
  try {
    const response = await fetch(`${API_URL}/equipment/${equipmentId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status }),
    })
    return response.ok
  } catch (error) {
    console.error('Error updating equipment:', error)
    return false
  }
}

const updateRental = async (rentalId: number, rentalData: any): Promise<boolean> => {
  try {
    const response = await fetch(`${API_URL}/rentals/${rentalId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(rentalData),
    })
    return response.ok
  } catch (error) {
    console.error('Error updating rental:', error)
    return false
  }
}

const getStatusBadge = (rental: Rental) => {
  if (rental.check_in_date) {
    return <Badge className="bg-green-100 text-green-800">Completed</Badge>
  }
  return <Badge className="bg-primary text-primary-foreground">Active</Badge>
}

export default function RentalsPage() {
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [sites, setSites] = useState<Site[]>([])
  const [activeRentals, setActiveRentals] = useState<Rental[]>([])
  const [allRentals, setAllRentals] = useState<Rental[]>([])
  const [loading, setLoading] = useState(true)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isCheckinDialogOpen, setIsCheckinDialogOpen] = useState(false)
  const [selectedRental, setSelectedRental] = useState<Rental | null>(null)
  
  const [newRental, setNewRental] = useState({
    equipment_id: '',
    customer_id: '',
    site_id: '',
    check_out_date: new Date().toISOString().split('T')[0],
    check_in_date: '',
    engine_hours_per_day: 8,
    idle_hours_per_day: 2,
    operating_days: 7
  })

  const [checkinData, setCheckinData] = useState({
    check_in_date: new Date().toISOString().split('T')[0],
    engine_hours_per_day: 0,
    idle_hours_per_day: 0
  })

  // Load data on component mount
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    const [equipmentData, customersData, sitesData, activeRentalsData, allRentalsData] = await Promise.all([
      fetchAvailableEquipment(),
      fetchCustomers(),
      fetchSites(),
      fetchActiveRentals(),
      fetchAllRentals()
    ])
    
    setEquipment(equipmentData)
    setCustomers(customersData)
    setSites(sitesData)
    setActiveRentals(activeRentalsData)
    setAllRentals(allRentalsData)
    setLoading(false)
  }

  const handleCreateRental = async () => {
    console.log('handleCreateRental called with:', newRental)
    
    if (!newRental.equipment_id || !newRental.customer_id || !newRental.site_id) {
      toast.error("Please select equipment, customer, and site")
      return
    }

    const rentalData = {
      equipment_id: parseInt(newRental.equipment_id),
      customer_id: parseInt(newRental.customer_id),
      site_id: parseInt(newRental.site_id),
      check_out_date: newRental.check_out_date,
      check_in_date: newRental.check_in_date || null,
      engine_hours_per_day: newRental.engine_hours_per_day,
      idle_hours_per_day: newRental.idle_hours_per_day,
      operating_days: newRental.operating_days,
      last_operator_id: parseInt(newRental.customer_id) // Same as customer_id
    }

    console.log('Prepared rental data:', rentalData)

    try {
      const created = await createRental(rentalData)
      if (created) {
        // Mark equipment as rented
        await updateEquipmentStatus(parseInt(newRental.equipment_id), 'rented')
        
        toast.success("Rental created successfully")
        setIsCreateDialogOpen(false)
        setNewRental({
          equipment_id: '',
          customer_id: '',
          site_id: '',
          check_out_date: new Date().toISOString().split('T')[0],
          check_in_date: '',
          engine_hours_per_day: 8,
          idle_hours_per_day: 2,
          operating_days: 7
        })
        loadData() // Reload all data
      } else {
        toast.error("Failed to create rental")
      }
    } catch (error) {
      console.error('Error in handleCreateRental:', error)
      toast.error("Failed to create rental")
    }
  }

  const handleCheckinRental = async () => {
    if (!selectedRental) return

    const updateData = {
      check_in_date: checkinData.check_in_date,
      engine_hours_per_day: checkinData.engine_hours_per_day,
      idle_hours_per_day: checkinData.idle_hours_per_day
    }

    const success = await updateRental(selectedRental.rental_id, updateData)
    if (success) {
      // Mark equipment as available
      await updateEquipmentStatus(selectedRental.equipment_id, 'available')
      
      toast.success("Rental checked in successfully")
      setIsCheckinDialogOpen(false)
      setSelectedRental(null)
      setCheckinData({
        check_in_date: new Date().toISOString().split('T')[0],
        engine_hours_per_day: 0,
        idle_hours_per_day: 0
      })
      loadData() // Reload all data
    } else {
      toast.error("Failed to check in rental")
    }
  }

  const openCheckinDialog = (rental: Rental) => {
    setSelectedRental(rental)
    setIsCheckinDialogOpen(true)
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground font-[family-name:var(--font-playfair-display)]">
              Rental Management
            </h1>
            <p className="text-muted-foreground">Create and manage equipment rentals.</p>
          </div>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
          <Button className="bg-primary hover:bg-primary/90">
            <Plus className="mr-2 h-4 w-4" />
                Create Rental
          </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Create New Rental</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="equipment">Equipment</Label>
                  <Select
                    value={newRental.equipment_id}
                    onValueChange={(value) => setNewRental({ ...newRental, equipment_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select equipment" />
                    </SelectTrigger>
                    <SelectContent>
                      {equipment.map((item) => (
                        <SelectItem key={item.equipment_id} value={item.equipment_id.toString()}>
                          {item.equipment_id}: {item.type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="customer">Customer</Label>
                  <Select
                    value={newRental.customer_id}
                    onValueChange={(value) => setNewRental({ ...newRental, customer_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select customer" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers.map((item) => (
                        <SelectItem key={item.customer_id} value={item.customer_id.toString()}>
                          {item.customer_id}: {item.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="site">Site</Label>
                  <Select
                    value={newRental.site_id}
                    onValueChange={(value) => setNewRental({ ...newRental, site_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select site" />
                    </SelectTrigger>
                    <SelectContent>
                      {sites.map((item) => (
                        <SelectItem key={item.site_id} value={item.site_id.toString()}>
                          {item.site_id}: {item.location}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="checkout">Check-out Date</Label>
                  <Input
                    type="date"
                    value={newRental.check_out_date}
                    onChange={(e) => setNewRental({ ...newRental, check_out_date: e.target.value })}
                  />
                </div>

                <div>
                  <Label htmlFor="checkin">Check-in Date (Optional)</Label>
                  <Input
                    type="date"
                    value={newRental.check_in_date}
                    onChange={(e) => setNewRental({ ...newRental, check_in_date: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="engine_hours">Engine Hours/Day</Label>
                    <Input
                      type="number"
                      step="0.5"
                      value={newRental.engine_hours_per_day}
                      onChange={(e) => setNewRental({ ...newRental, engine_hours_per_day: parseFloat(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="idle_hours">Idle Hours/Day</Label>
                    <Input
                      type="number"
                      step="0.5"
                      value={newRental.idle_hours_per_day}
                      onChange={(e) => setNewRental({ ...newRental, idle_hours_per_day: parseFloat(e.target.value) })}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="operating_days">Operating Days</Label>
                  <Input
                    type="number"
                    value={newRental.operating_days}
                    onChange={(e) => setNewRental({ ...newRental, operating_days: parseInt(e.target.value) })}
                  />
        </div>

                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateRental}>
                    Create Rental
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Active Rentals */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-card-foreground font-[family-name:var(--font-playfair-display)]">
              Active Rentals
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading rentals...</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Rental ID</TableHead>
                    <TableHead>Equipment</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Site</TableHead>
                    <TableHead>Check-out Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeRentals.map((rental) => (
                    <TableRow key={rental.rental_id}>
                      <TableCell className="font-medium">{rental.rental_id}</TableCell>
                      <TableCell>{rental.equipment_id}</TableCell>
                      <TableCell>{rental.customer_id}</TableCell>
                      <TableCell>{rental.site_id}</TableCell>
                      <TableCell>{rental.check_out_date}</TableCell>
                      <TableCell>{getStatusBadge(rental)}</TableCell>
                      <TableCell>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => openCheckinDialog(rental)}
                        >
                          Check-in
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            {!loading && activeRentals.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No active rentals
              </div>
            )}
          </CardContent>
        </Card>

        {/* All Rentals */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-card-foreground font-[family-name:var(--font-playfair-display)]">
              All Rentals
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading rentals...</div>
            ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rental ID</TableHead>
                  <TableHead>Equipment</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Site</TableHead>
                    <TableHead>Check-out</TableHead>
                    <TableHead>Check-in</TableHead>
                    <TableHead>Engine Hours/Day</TableHead>
                    <TableHead>Idle Hours/Day</TableHead>
                    <TableHead>Operating Days</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                  {allRentals.map((rental) => (
                    <TableRow key={rental.rental_id}>
                      <TableCell className="font-medium">{rental.rental_id}</TableCell>
                      <TableCell>{rental.equipment_id}</TableCell>
                      <TableCell>{rental.customer_id}</TableCell>
                      <TableCell>{rental.site_id}</TableCell>
                      <TableCell>{rental.check_out_date}</TableCell>
                      <TableCell>{rental.check_in_date || 'Not checked in'}</TableCell>
                      <TableCell>{rental.engine_hours_per_day || 'N/A'}</TableCell>
                      <TableCell>{rental.idle_hours_per_day || 'N/A'}</TableCell>
                      <TableCell>{rental.operating_days || 'N/A'}</TableCell>
                      <TableCell>{getStatusBadge(rental)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            )}
            {!loading && allRentals.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No rentals found
              </div>
            )}
          </CardContent>
        </Card>

        {/* Check-in Dialog */}
        <Dialog open={isCheckinDialogOpen} onOpenChange={setIsCheckinDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Check-in Rental</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="checkin_date">Check-in Date</Label>
                <Input
                  type="date"
                  value={checkinData.check_in_date}
                  onChange={(e) => setCheckinData({ ...checkinData, check_in_date: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="final_engine_hours">Final Engine Hours</Label>
                  <Input
                    type="number"
                    step="0.5"
                    value={checkinData.engine_hours_per_day}
                    onChange={(e) => setCheckinData({ ...checkinData, engine_hours_per_day: parseFloat(e.target.value) })}
                  />
                </div>
                <div>
                  <Label htmlFor="final_idle_hours">Final Idle Hours</Label>
                  <Input
                    type="number"
                    step="0.5"
                    value={checkinData.idle_hours_per_day}
                    onChange={(e) => setCheckinData({ ...checkinData, idle_hours_per_day: parseFloat(e.target.value) })}
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setIsCheckinDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCheckinRental}>
                  Check-in Rental
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  )
}
