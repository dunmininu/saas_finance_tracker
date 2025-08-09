export const dynamic = "force-dynamic";

export const metadata = {
  // Ensure auth pages are not cached by proxies/browsers
  // Next will emit Cache-Control headers accordingly when paired with middleware/headers if needed
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}


