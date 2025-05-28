"use client";
import { Suspense, useEffect, useState } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { zodResolver } from "@hookform/resolvers/zod";
// import { useReCaptcha } from "next-recaptcha-v3";
import MicrosoftLogin from "react-microsoft-login";
import version from "../../../../../version.json";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { toast } from "sonner";
import { z } from "zod";
// import { AuthenticatedTemplate, UnauthenticatedTemplate, useMsal } from '@azure/msal-react';
// import { EventType, EventMessage, PublicClientApplication } from '@azure/msal-browser';

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useApiAuthentication } from "@/lib/hooks/use-api-authentication";
// import { useMsalAuth } from "@/lib/hooks/use-msal-auth";
// import { loginRequest } from "@/lib/msal-config";
import { Loader2Icon } from "lucide-react";

const formSchema = z.object({
  username: z.string().min(2, "Username is required").max(255),
  password: z.string().min(2, "Password is required").max(255),
});

export const LoginForm = () => {
  return (
    <Suspense>
      <LoginFormComponent />
    </Suspense>
  );
};

export function LoginFormComponent({ className, ...props }: React.ComponentProps<"div">) {
  const router = useRouter();
  // const { executeRecaptcha } = useReCaptcha();


  const { isLoading, signIn, signInWithSocial, signOut } = useApiAuthentication();

  // Use our custom hook for MSAL authentication
  /* const { instance } = useMsal();
  const {
    isAuthenticated,
    account,
    isInitialized,
    loginRedirect,
    loginPopup
  } = useMsalAuth(); */

  // const { msalInstance } = useMsalAuth();

  // Handle Microsoft login through redirect flow
  /* const handleLoginRedirect = async () => {
    try {
      await loginRedirect();
    } catch (error) {
      console.error("Login redirect failed:", error);
      toast.error("Login failed. Please try again.");
    }
  }; */

  // get code in hash # in url
  const [code, setCode] = useState<string | null>(null);

  /* useEffect(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash;
      const params = new URLSearchParams(hash.replace("#", "?"));
      setCode(params.get("code"));
    }
  }, []);

  useEffect(() => {
    if (!code) {
      return;
    }
    const tokenSignIn = async () => {
      const resultSignIn = await signInWithSocial(code, "", "microsoft");
      if (resultSignIn && resultSignIn.result === "success") {
        router.push(`/`);
      }
    }
    tokenSignIn();

  }, [code]); */

  // Handle Microsoft login through popup flow (alternative method)
  /* const handleLoginPopup = async () => {
    try {
      const result = await loginPopup();
      if (result.success && result.accessToken) {
        const resultSignIn = await signInWithSocial(
          result.accessToken,
          "", // No state in popup flow
          "microsoft"
        );
        if (resultSignIn?.result === "success") {
          router.push('/');
        }
      } else if (result.error) {
        toast.error(`Sign in failed: ${result.error.message}`);
      }
    } catch (error) {
      console.error("Login popup failed:", error);
      toast.error("Login failed. Please try again.");
    }
  }; */

  // Track Microsoft login state
  const [isMicrosoftAuthenticating, setIsMicrosoftAuthenticating] = useState(false);

  useEffect(() => {
    // Clear any previous authentication on component mount
    signOut();

  }, []);

  /* useEffect(() => {
    // Clear any previous authentication on component mount
    signOut();

    // Check if we already have a Microsoft account authenticated and use it
    if (isInitialized && isAuthenticated && account) {
      handleMicrosoftAuth();
    }
  }, [isInitialized, isAuthenticated, account]); */

  // Handle Microsoft authentication with our API
  /* const handleMicrosoftAuth = async () => {
    try {
      if (!account) return;

      setIsMicrosoftAuthenticating(true);

      // Get fresh access token
      if (!msalInstance) {
        toast.error("Authentication service not available");
        return;
      }

      // Attempt to get token silently
      const tokenRequest = {
        scopes: ["openid", "profile", "email", "User.Read"],
        account: account
      };

      try {
        const response = await msalInstance.acquireTokenSilent(tokenRequest);
        if (response?.accessToken) {
          const resultSignIn = await signInWithSocial(
            response.accessToken,
            "",
            "microsoft"
          );

          if (resultSignIn?.result === "success") {
            router.push("/");
          } else {
            toast.error("Failed to authenticate with your account");
          }
        }
      } catch (error) {
        console.error("Failed to get access token:", error);
        toast.error("Authentication error. Please try again.");
      }
    } finally {
      setIsMicrosoftAuthenticating(false);
    }
  }; */

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    const { username, password } = values;
    // const captcha = await executeRecaptcha("form_submit");
    const captcha = "";

    const resultSignIn = await signIn(username, password, captcha);
    if (resultSignIn && resultSignIn.result === "success") {
      router.push(`/`);
    }
    return false;
  };

  // Legacy auth handler for the MicrosoftLogin component
  const authHandler = async (err: any, data: any) => {

    if (err) {
      console.error("Microsoft authentication error:", err);
      toast.error("Sign in failed: " + (err.message || "Unknown error"));
      return;
    }

    if (data?.accessToken) {
      const resultSignIn = await signInWithSocial(data.accessToken, data.state ?? "", "microsoft");
      if (resultSignIn && resultSignIn.result === "success") {
        router.push(`/`);
      } else {
        toast.error("Sign in failed: Something wrong, please try again");
      }
    } else {
      toast.error("Sign in failed: No access token received");
    }
  };
  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <div className="relative w-full">
        {/* Glow effect */}
        <div className="absolute -inset-0.5 rounded-xl bg-gradient-to-r from-orange-400 via-red-500 to-pink-500 opacity-75 blur-xl"></div>
        <Card className="relative  rounded-lg bg-white p-6 shadow-lg">
          <CardContent className="flex p-0  gap-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="p-6 md:p-8  w-full">
                <div className="flex flex-col gap-6">
                  <div className="flex flex-col items-center text-center">
                    <h1 className="text-2xl font-bold">Welcome back</h1>
                    <p className="text-muted-foreground text-balance">
                      Login to your UA-Booster account
                    </p>
                  </div>
                  {process.env.NEXT_PUBLIC_ENVIRONMENT !== "productionX" && (
                    <>
                      <div className="grid gap-2">
                        <FormField
                          control={form.control}
                          name="username"
                          render={({ field }) => (
                            <FormItem className="w-full space-y-1">
                              <FormLabel>Your VNG Domain (*)</FormLabel>
                              <FormControl>
                                <Input placeholder="" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        {/* <Label htmlFor="email">Your VNG Domain</Label>
                  <Input name="domain" type="text" placeholder="" required /> */}
                      </div>
                      <div className="grid gap-2">
                        <FormField
                          control={form.control}
                          name="password"
                          render={({ field }) => (
                            <FormItem className="w-full space-y-1">
                              <FormLabel>Password (*)</FormLabel>
                              <FormControl>
                                <Input type="password" placeholder="" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        {/* <div className="flex items-center">
                    <Label htmlFor="password">Password</Label>
                    <a
                      href="#"
                      className="ml-auto text-sm underline-offset-2 hover:underline"
                    >
                      Forgot your password?
                    </a>
                  </div>
                  <Input name="password" type="password" required /> */}
                      </div>
                      <Button disabled={isLoading} className="w-full">
                        {isLoading ? <Loader2Icon className="mr-2 h-4 w-4 animate-spin" /> : "Login"}
                      </Button>

                      {/* <Button type="submit" className="w-full">
                  Login
                </Button> */}
                      <div className="after:border-border relative text-center text-sm after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-t">
                        <span className="bg-background text-muted-foreground relative z-10 px-2">
                          Or continue with
                        </span>
                      </div>
                    </>)}
                  <div className="flex flex-col items-center justify-center gap-4">
                    {/* Primary Microsoft login button using our custom hook */}
                    {/* <Button
                      onClick={handleLoginRedirect}
                      disabled={isLoading || isMicrosoftAuthenticating}
                      type="button"
                      variant="outline"
                      className="w-80 relative overflow-hidden group hidden"
                    >
                      {isLoading || isMicrosoftAuthenticating ? (
                        <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <div className="flex items-center gap-2">
                          <Image
                            alt="Microsoft logo"
                            src="/assets/images/microsoft_logo.svg"
                            width={24}
                            height={24}
                            className="transition-transform group-hover:scale-110"
                          />
                          <span>Login with Microsoft</span>
                        </div>
                      )}
                      <span className="absolute bottom-0 left-0 h-0.5 w-0 bg-primary transition-all duration-300 ease-in-out group-hover:w-full"></span>
                    </Button> */}

                    {/* Fallback using MicrosoftLogin component for compatibility */}
                    <div>
                      <MicrosoftLogin
                        // debug={true}
                        // forceRedirectStrategy={true}
                        // prompt="login"
                        // useLocalStorageCache
                        // redirectUri="http://localhost:3000/login/"
                        graphScopes={["user.read", "email"]}
                        clientId={process.env.NEXT_PUBLIC_MICROSOFT_OAUTH_APP_ID}
                        authCallback={authHandler}
                        tenantUrl={process.env.NEXT_PUBLIC_MICROSOFT_OAUTH_TENANT_URL}
                      >
                        <Button disabled={isLoading || isMicrosoftAuthenticating} type="button" variant="outline" className="w-80 relative overflow-hidden group">
                          {isLoading || isMicrosoftAuthenticating ? <Loader2Icon className="mr-2 h-4 w-4 animate-spin" /> : <Image
                            alt=""
                            src="/assets/images/microsoft_logo.svg"
                            width={24}
                            height={24}
                          />}
                          <span>Login with Microsoft</span>
                          <span className="absolute bottom-0 left-0 h-0.5 w-0 bg-primary transition-all duration-300 ease-in-out group-hover:w-full"></span>
                        </Button>
                      </MicrosoftLogin>
                    </div>
                  </div>
                  <div className="text-center text-sm">
                    Don&apos;t have an account? <br />
                    Please contact Marketing Team.
                    {/* <a href="#" className="underline underline-offset-4">
                  Sign up
                </a> */}
                  </div>
                </div>
              </form>
            </Form>
            <div className="bg-muted/50  w-full hidden md:flex items-center justify-center rounded-lg">
              <img
                src="/assets/images/zps_icon_square_bg_white.jpg"
                alt="Image"
                className="h-50 rounded-xl shadow-md object-cover dark:brightness-[0.2] dark:grayscale"
              />
              {/* <Image
                alt=""
                fill={true}
                src="/assets/images/login_header.jpg"
                className="absolute inset-0 h-full w-full rounded-lg object-cover dark:brightness-[0.2] dark:grayscale"
              ></Image> */}
              {/* <img
              src="/assets/images/login_header.jpg"
              alt="Image"
              className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"
            /> */}
            </div>
          </CardContent>
        </Card>
      </div>
      {/* <div className="text-balance text-center text-xs text-muted-foreground [&_a]:underline [&_a]:underline-offset-4 [&_a]:hover:text-primary">
        By clicking continue, you agree to our <a href="#">Terms of Service</a>{" "}
        and <a href="#">Privacy Policy</a>.
      </div> */}
      <div className="text-muted-foreground [&_a]:hover:text-primary flex flex-col text-center text-xs text-balance [&_a]:underline [&_a]:underline-offset-4">
        ©{new Date().getFullYear()} ZingPlay. All rights reserved.
        <small>
          Version: {version.major}.{version.minor}.{version.revision}
        </small>
      </div>
    </div>
  );
}
