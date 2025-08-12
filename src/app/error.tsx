// app/error.tsx or app/error.js
'use client'; // Error boundaries must be client components

import { useEffect } from 'react';
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function Error({ error, reset }: { error: Error; reset: () => void; }) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error(error);
  }, [error]);

  return (
    <div className='flex items-center justify-center h-screen bg-gray-100'>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>UA Booster</CardTitle>
          <CardDescription>

          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className='flex gap-2 flex-col items-start justify-start'>
            <div>We encountered an error while processing your request.
            Please try again later or contact support if the issue persists.</div>
            <div>Please contact @quangdn3 for assistance.</div>
          </div>
        </CardContent>
        <CardFooter className="flex gap-2">
          <Button onClick={() => reset()}>
            Try again
          </Button>
          <Button onClick={() => document.location.href = '/' } variant="outline">
            Back to Home
          </Button>
        </CardFooter>
      </Card>

    </div>
  );
}
