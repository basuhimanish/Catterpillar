"use client"

import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Search, Filter, Truck, X } from "lucide-react"
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"

// API base URL
const API_URL = "http://localhost:8000"

// Equipment interface
interface Equipment {
  equipment_id: number
  type: string
  status: string
}

// Fetch equipment from API
const fetchEquipment = async (): Promise<Equipment[]> => {
  try {
    console.log('Fetching equipment from:', `${API_URL}/equipment/`)
    const response = await fetch(`${API_URL}/equipment/`)
    console.log('Response status:', response.status)
    
    if (!response.ok) {
      const errorText = await response.text()
      console.error('Response error:', errorText)
      throw new Error(`Failed to fetch equipment: ${response.status} ${errorText}`)
    }
    
    const data = await response.json()
    console.log('Fetched equipment data:', data)
    return data
  } catch (error) {
    console.error('Error fetching equipment:', error)
    return []
  }
}

// Create equipment
const createEquipment = async (equipmentData: { type: string; status: string }): Promise<Equipment | null> => {
  try {
    console.log('Sending request to:', `${API_URL}/equipment/`)
    console.log('Request data:', equipmentData)
    
    const response = await fetch(`${API_URL}/equipment/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(equipmentData),
    })
    
    console.log('Response status:', response.status)
    
    if (!response.ok) {
      const errorText = await response.text()
      console.error('Response error:', errorText)
      throw new Error(`Failed to create equipment: ${response.status} ${errorText}`)
    }
    
    const result = await response.json()
    console.log('Created equipment:', result)
    return result
  } catch (error) {
    console.error('Error creating equipment:', error)
    return null
  }
}

// Update equipment status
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

const getStatusBadge = (status: string) => {
  switch (status) {
    case "available":
      return <Badge className="bg-green-100 text-green-800">Available</Badge>
    case "rented":
      return <Badge className="bg-primary text-primary-foreground">Rented</Badge>
    case "maintenance":
      return <Badge variant="destructive">Maintenance</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

export default function EquipmentPage() {
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [loading, setLoading] = useState(true)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [newEquipment, setNewEquipment] = useState({ type: '', status: 'available' })
  const [searchTerm, setSearchTerm] = useState('')

  // Load equipment on component mount
  useEffect(() => {
    loadEquipment()
  }, [])

  const loadEquipment = async () => {
    setLoading(true)
    const data = await fetchEquipment()
    setEquipment(data)
    setLoading(false)
  }

  const handleAddEquipment = async () => {
    if (!newEquipment.type.trim()) {
      toast.error("Equipment type is required")
      return
    }

    console.log('Creating equipment:', newEquipment)
    
    try {
      const created = await createEquipment(newEquipment)
      if (created) {
        toast.success(`Equipment created with ID ${created.equipment_id}`)
        setIsAddDialogOpen(false)
        setNewEquipment({ type: '', status: 'available' })
        loadEquipment() // Reload the list
      } else {
        toast.error("Failed to create equipment")
      }
    } catch (error) {
      console.error('Error in handleAddEquipment:', error)
      toast.error("Failed to create equipment")
    }
  }

  const handleMarkMaintenance = async (equipmentId: number) => {
    const success = await updateEquipmentStatus(equipmentId, 'maintenance')
    if (success) {
      toast.success("Equipment marked as maintenance")
      loadEquipment() // Reload the list
    } else {
      toast.error("Failed to update equipment status")
    }
  }

  const handleMarkAvailable = async (equipmentId: number) => {
    const success = await updateEquipmentStatus(equipmentId, 'available')
    if (success) {
      toast.success("Equipment marked as available")
      loadEquipment() // Reload the list
    } else {
      toast.error("Failed to update equipment status")
    }
  }

  // Filter equipment based on search term
  const filteredEquipment = equipment.filter(item =>
    item.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.equipment_id.toString().includes(searchTerm)
  )

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground font-[family-name:var(--font-playfair-display)]">
              Equipment Management
            </h1>
            <p className="text-muted-foreground">Manage your CAT equipment inventory and status.</p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90">
                <Plus className="mr-2 h-4 w-4" />
                Add Equipment
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Equipment</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="type">Equipment Type</Label>
                  <Input
                    id="type"
                    placeholder="e.g., Excavator, Bulldozer"
                    value={newEquipment.type}
                    onChange={(e) => setNewEquipment({ ...newEquipment, type: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={newEquipment.status}
                    onValueChange={(value) => setNewEquipment({ ...newEquipment, status: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="available">Available</SelectItem>
                      <SelectItem value="maintenance">Maintenance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleAddEquipment}>
                    Create Equipment
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <Card className="bg-card border-border">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search equipment..." 
                  className="pl-10 bg-input border-border"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button variant="outline" className="shrink-0 bg-transparent">
                <Filter className="mr-2 h-4 w-4" />
                Filter
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Equipment Table */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-card-foreground font-[family-name:var(--font-playfair-display)]">
              Equipment Inventory
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading equipment...</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Equipment ID</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEquipment.map((item) => (
                    <TableRow key={item.equipment_id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center space-x-2">
                          <Truck className="h-4 w-4 text-muted-foreground" />
                          <span>{item.equipment_id}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{item.type}</div>
                      </TableCell>
                      <TableCell>{getStatusBadge(item.status)}</TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          {item.status === 'available' && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleMarkMaintenance(item.equipment_id)}
                            >
                              Mark Maintenance
                            </Button>
                          )}
                          {item.status === 'maintenance' && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleMarkAvailable(item.equipment_id)}
                            >
                              Mark Available
                            </Button>
                          )}
                          {item.status === 'rented' && (
                            <Badge variant="secondary">Currently Rented</Badge>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            {!loading && filteredEquipment.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No equipment found
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
