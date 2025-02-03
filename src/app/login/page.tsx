import { LoginForm } from "@/components/layout/pages/login/login-form";
// import { ReCaptchaProvider } from "next-recaptcha-v3";

export const metadata = {
  title: "Sign in - The Creator",
  description: "",
};

export default function LoginPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-muted p-6 md:p-10">
      <div className="w-full max-w-sm md:max-w-3xl">
        {/* <ReCaptchaProvider
          reCaptchaKey={process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY}
        > */}
          <LoginForm />
        {/* </ReCaptchaProvider> */}
      </div>
    </div>
  );
}
