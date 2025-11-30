import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, MapPin, Clock, Info, Star } from "lucide-react";
import AudioPlayer from "@/components/audio-player";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function GhatDetails() {
  const { id } = useParams();
  const ghatId = parseInt(id || "1");

  const { data: ghat, isLoading, error } = useQuery({
    queryKey: ['ghat', ghatId],
    queryFn: async () => {
      const response = await fetch(`/api/ghats/${ghatId}`);
      if (!response.ok) throw new Error('Failed to fetch ghat details');
      return response.json();
    }
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 p-8">
        <div className="max-w-4xl mx-auto">
          <Skeleton className="h-12 w-48 mb-6" />
          <Card>
            <CardHeader>
              <Skeleton className="h-8 w-64" />
              <Skeleton className="h-4 w-32 mt-2" />
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-64 w-full" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (error || !ghat) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 p-8">
        <div className="max-w-4xl mx-auto">
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-red-500">Failed to load ghat details</p>
              <Link href="/">
                <Button className="mt-4">Return to Home</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 p-8">
      <div className="max-w-4xl mx-auto">
        <Link href="/">
          <Button variant="ghost" className="mb-6 text-white hover:text-gray-200">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Home
          </Button>
        </Link>

        <Card className="overflow-hidden">
          <CardHeader className="pb-4">
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-3xl">{ghat.name}</CardTitle>
                <CardDescription className="text-xl mt-2">{ghat.hindiName}</CardDescription>
              </div>
              <Badge variant={ghat.category === 'main' ? 'default' : 'secondary'}>
                {ghat.category}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {ghat.imageUrl && (
              <img 
                src={ghat.imageUrl} 
                alt={ghat.name}
                className="w-full h-64 object-cover rounded-lg"
              />
            )}

            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold mb-2">Description</h3>
                <p className="text-gray-700">{ghat.description}</p>
              </div>

              {ghat.significance && (
                <div className="flex items-start space-x-2">
                  <Star className="h-5 w-5 text-yellow-500 mt-0.5" />
                  <div>
                    <h4 className="font-medium">Significance</h4>
                    <p className="text-gray-700">{ghat.significance}</p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ghat.timings && (
                  <div className="flex items-start space-x-2">
                    <Clock className="h-5 w-5 text-gray-500 mt-0.5" />
                    <div>
                      <h4 className="font-medium">Timings</h4>
                      <p className="text-gray-700">{ghat.timings}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-start space-x-2">
                  <MapPin className="h-5 w-5 text-gray-500 mt-0.5" />
                  <div>
                    <h4 className="font-medium">Location</h4>
                    <p className="text-gray-700">
                      {ghat.latitude.toFixed(4)}, {ghat.longitude.toFixed(4)}
                    </p>
                  </div>
                </div>
              </div>

              {ghat.accessibility && (
                <div className="flex items-start space-x-2">
                  <Info className="h-5 w-5 text-gray-500 mt-0.5" />
                  <div>
                    <h4 className="font-medium">Accessibility</h4>
                    <p className="text-gray-700">{ghat.accessibility}</p>
                  </div>
                </div>
              )}

              {ghat.nearbyAttractions && ghat.nearbyAttractions.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Nearby Attractions</h4>
                  <div className="flex flex-wrap gap-2">
                    {ghat.nearbyAttractions.map((attraction: string, index: number) => (
                      <Badge key={index} variant="outline">
                        {attraction}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4">
              <h3 className="text-lg font-semibold mb-4">Audio Guide</h3>
              <AudioPlayer 
                ghatId={ghatId} 
                language="english" 
                userId={`user_${Date.now()}`}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
