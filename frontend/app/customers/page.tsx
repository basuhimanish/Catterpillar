"use client"

import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Users, MapPin, Building, Mail, Phone } from "lucide-react"
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"

// API base URL
const API_URL = "http://localhost:8000"

// Interfaces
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

// API functions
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

const createCustomer = async (customerData: { name: string; contact: string }): Promise<Customer | null> => {
  try {
    const response = await fetch(`${API_URL}/customers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(customerData),
    })
    if (!response.ok) throw new Error('Failed to create customer')
    return await response.json()
  } catch (error) {
    console.error('Error creating customer:', error)
    return null
  }
}

const createSite = async (siteData: { location: string; customer_id: number }): Promise<Site | null> => {
  try {
    const response = await fetch(`${API_URL}/sites`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(siteData),
    })
    if (!response.ok) throw new Error('Failed to create site')
    return await response.json()
  } catch (error) {
    console.error('Error creating site:', error)
    return null
  }
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [sites, setSites] = useState<Site[]>([])
  const [loading, setLoading] = useState(true)
  const [isCustomerDialogOpen, setIsCustomerDialogOpen] = useState(false)
  const [isSiteDialogOpen, setIsSiteDialogOpen] = useState(false)
  
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    contact: ''
  })

  const [newSite, setNewSite] = useState({
    location: '',
    customer_id: ''
  })

  // Load data on component mount
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    const [customersData, sitesData] = await Promise.all([
      fetchCustomers(),
      fetchSites()
    ])
    
    setCustomers(customersData)
    setSites(sitesData)
    setLoading(false)
  }

  const handleCreateCustomer = async () => {
    if (!newCustomer.name.trim()) {
      toast.error("Customer name is required")
      return
    }

    const created = await createCustomer(newCustomer)
    if (created) {
      toast.success(`Customer created with ID ${created.customer_id}`)
      setIsCustomerDialogOpen(false)
      setNewCustomer({ name: '', contact: '' })
      loadData() // Reload the list
    } else {
      toast.error("Failed to create customer")
    }
  }

  const handleCreateSite = async () => {
    if (!newSite.location.trim() || !newSite.customer_id) {
      toast.error("Site location and customer are required")
      return
    }

    const siteData = {
      location: newSite.location,
      customer_id: parseInt(newSite.customer_id)
    }

    const created = await createSite(siteData)
    if (created) {
      toast.success(`Site created with ID ${created.site_id}`)
      setIsSiteDialogOpen(false)
      setNewSite({ location: '', customer_id: '' })
      loadData() // Reload the list
    } else {
      toast.error("Failed to create site")
    }
  }

  // Group sites by customer
  const sitesByCustomer = sites.reduce((acc, site) => {
    const customer = customers.find(c => c.customer_id === site.customer_id)
    const customerName = customer ? customer.name : `Customer ${site.customer_id}`
    
    if (!acc[customerName]) {
      acc[customerName] = []
    }
    acc[customerName].push(site)
    return acc
  }, {} as Record<string, Site[]>)

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground font-[family-name:var(--font-playfair-display)]">
              Customer Management
            </h1>
            <p className="text-muted-foreground">Manage customers and their sites.</p>
          </div>
          <div className="flex space-x-2">
            <Dialog open={isCustomerDialogOpen} onOpenChange={setIsCustomerDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Users className="mr-2 h-4 w-4" />
                  Add Customer
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Customer</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="name">Customer Name</Label>
                    <Input
                      id="name"
                      placeholder="e.g., ACME Construction"
                      value={newCustomer.name}
                      onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="contact">Contact Information</Label>
                    <Input
                      id="contact"
                      placeholder="e.g., contact@acme.com"
                      value={newCustomer.contact}
                      onChange={(e) => setNewCustomer({ ...newCustomer, contact: e.target.value })}
                    />
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setIsCustomerDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleCreateCustomer}>
                      Create Customer
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={isSiteDialogOpen} onOpenChange={setIsSiteDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary/90">
                  <MapPin className="mr-2 h-4 w-4" />
                  Add Site
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Site</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="customer">Customer</Label>
                    <Select
                      value={newSite.customer_id}
                      onValueChange={(value) => setNewSite({ ...newSite, customer_id: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select customer" />
                      </SelectTrigger>
                      <SelectContent>
                        {customers.map((customer) => (
                          <SelectItem key={customer.customer_id} value={customer.customer_id.toString()}>
                            {customer.customer_id}: {customer.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="location">Site Location</Label>
                    <Input
                      id="location"
                      placeholder="e.g., Houston Plant"
                      value={newSite.location}
                      onChange={(e) => setNewSite({ ...newSite, location: e.target.value })}
                    />
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setIsSiteDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleCreateSite}>
                      Create Site
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Customers Table */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-card-foreground font-[family-name:var(--font-playfair-display)]">
              Customers
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading customers...</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Sites</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customers.map((customer) => (
                    <TableRow key={customer.customer_id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center space-x-2">
                          <Building className="h-4 w-4 text-muted-foreground" />
                          <span>{customer.customer_id}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{customer.name}</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-1">
                          <Mail className="h-3 w-3 text-muted-foreground" />
                          <span className="text-sm">{customer.contact || 'No contact'}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {sitesByCustomer[customer.name]?.map((site) => (
                            <Badge key={site.site_id} variant="secondary" className="text-xs">
                              {site.location}
                            </Badge>
                          )) || <span className="text-muted-foreground text-sm">No sites</span>}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            {!loading && customers.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No customers found
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sites Table */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-card-foreground font-[family-name:var(--font-playfair-display)]">
              Sites
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading sites...</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Site ID</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Customer</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sites.map((site) => {
                    const customer = customers.find(c => c.customer_id === site.customer_id)
                    return (
                      <TableRow key={site.site_id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center space-x-2">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <span>{site.site_id}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{site.location}</div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-1">
                            <Users className="h-3 w-3 text-muted-foreground" />
                            <span className="text-sm">
                              {customer ? `${customer.customer_id}: ${customer.name}` : `Customer ${site.customer_id}`}
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
            {!loading && sites.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No sites found
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
