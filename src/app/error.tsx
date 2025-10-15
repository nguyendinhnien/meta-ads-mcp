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
import { AlertCircleIcon, } from "lucide-react"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"

export default function Error({ error, reset }: { error: Error; reset: () => void; }) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error(error);
  }, [error]);

  return (
    <div className='flex items-center justify-center h-screen bg-gray-100'>
      <Card className="w-full max-w-md">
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
            {process.env.NEXT_PUBLIC_ENVIRONMENT != "production" && <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertTitle>Errors</AlertTitle>
              <AlertDescription>
                <p>{error.message}</p>
                {error.stack && (
                  <details className="text-xs max-h-50 overflow-auto mt-2">
                    <summary className="cursor-pointer hover:text-destructive-foreground/80">
                      Stack trace
                    </summary>
                    <pre className="mt-2 whitespace-pre-wrap break-all text-xs font-mono bg-muted p-2 rounded">
                      {error.stack}
                    </pre>
                  </details>
                )}
                {(error as any).digest && (
                  <p className="text-xs text-muted-foreground">
                    <strong>Error ID:</strong> {(error as any).digest}
                  </p>
                )}
              </AlertDescription>
            </Alert>}
          </div>
        </CardContent>
        <CardFooter className="flex gap-2">
          <Button onClick={() => reset()}>
            Try again
          </Button>
          <Button onClick={() => document.location.href = '/'} variant="outline">
            Back to Home
          </Button>
        </CardFooter>
      </Card>

    </div>
  );
}
