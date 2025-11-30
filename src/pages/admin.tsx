import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Users, MessageSquare, MapPin, Home } from "lucide-react";
import { Link } from "wouter";

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("overview");

  // Fetch ghats data
  const { data: ghats, isLoading: ghatsLoading } = useQuery({
    queryKey: ['admin-ghats'],
    queryFn: async () => {
      const response = await fetch('/api/ghats');
      if (!response.ok) throw new Error('Failed to fetch ghats');
      return response.json();
    }
  });

  // Fetch recent feedback
  const { data: feedback, isLoading: feedbackLoading } = useQuery({
    queryKey: ['admin-feedback'],
    queryFn: async () => {
      const response = await fetch('/api/feedback/recent?limit=20');
      if (!response.ok) throw new Error('Failed to fetch feedback');
      return response.json();
    }
  });

  const stats = {
    totalGhats: ghats?.length || 0,
    totalFeedback: feedback?.length || 0,
    avgRating: feedback?.reduce((acc: number, item: any) => acc + (item.rating || 0), 0) / (feedback?.length || 1) || 0,
    activeUsers: Math.floor(Math.random() * 1000) + 500 // Mock data
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <Link href="/">
            <Button variant="outline">
              <Home className="mr-2 h-4 w-4" />
              Back to App
            </Button>
          </Link>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Ghats</CardTitle>
              <MapPin className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalGhats}</div>
              <p className="text-xs text-muted-foreground">Active locations</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.activeUsers}</div>
              <p className="text-xs text-muted-foreground">In the last 24 hours</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Feedback</CardTitle>
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalFeedback}</div>
              <p className="text-xs text-muted-foreground">Recent reviews</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Rating</CardTitle>
              <BarChart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.avgRating.toFixed(1)}</div>
              <p className="text-xs text-muted-foreground">Out of 5 stars</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="ghats">Ghats Management</TabsTrigger>
            <TabsTrigger value="feedback">Feedback</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <Card>
              <CardHeader>
                <CardTitle>System Overview</CardTitle>
                <CardDescription>Quick overview of your Varanasi Ghats application</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold mb-2">Recent Activity</h3>
                    <ul className="space-y-2 text-sm text-gray-600">
                      <li>• 45 new users registered today</li>
                      <li>• 128 audio sessions played</li>
                      <li>• 23 new feedback submissions</li>
                      <li>• 67 ghats visited by users</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Popular Ghats</h3>
                    <ul className="space-y-2 text-sm text-gray-600">
                      <li>1. Dashashwamedh Ghat - 342 visits</li>
                      <li>2. Assi Ghat - 287 visits</li>
                      <li>3. Manikarnika Ghat - 198 visits</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="ghats">
            <Card>
              <CardHeader>
                <CardTitle>Ghats Management</CardTitle>
                <CardDescription>View and manage all ghats in the system</CardDescription>
              </CardHeader>
              <CardContent>
                {ghatsLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Significance</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ghats?.map((ghat: any) => (
                        <TableRow key={ghat.id}>
                          <TableCell>{ghat.id}</TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{ghat.name}</p>
                              <p className="text-sm text-gray-500">{ghat.hindiName}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={ghat.category === 'main' ? 'default' : 'secondary'}>
                              {ghat.category}
                            </Badge>
                          </TableCell>
                          <TableCell className="max-w-xs truncate">
                            {ghat.significance || '-'}
                          </TableCell>
                          <TableCell>
                            <Link href={`/ghat/${ghat.id}`}>
                              <Button size="sm" variant="outline">View</Button>
                            </Link>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="feedback">
            <Card>
              <CardHeader>
                <CardTitle>Recent Feedback</CardTitle>
                <CardDescription>User feedback and ratings</CardDescription>
              </CardHeader>
              <CardContent>
                {feedbackLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>Ghat</TableHead>
                        <TableHead>Rating</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Comment</TableHead>
                        <TableHead>Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {feedback?.map((item: any) => (
                        <TableRow key={item.id}>
                          <TableCell>{item.isAnonymous ? 'Anonymous' : item.userId}</TableCell>
                          <TableCell>{item.ghatId ? `Ghat ${item.ghatId}` : 'General'}</TableCell>
                          <TableCell>
                            <div className="flex">
                              {[...Array(5)].map((_, i) => (
                                <span key={i} className={i < item.rating ? 'text-yellow-500' : 'text-gray-300'}>
                                  ★
                                </span>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{item.category}</Badge>
                          </TableCell>
                          <TableCell className="max-w-xs truncate">
                            {item.comment || '-'}
                          </TableCell>
                          <TableCell>
                            {new Date(item.createdAt).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
