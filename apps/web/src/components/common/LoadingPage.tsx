import { LoaderCircle } from "lucide-react";

interface LoadingPageProps {
  message: string;
}

export default function LoadingPage({ message }: LoadingPageProps) {
  return (
    <div
      className="flex min-h-screen w-full flex-col items-center justify-center gap-3"
      role="status"
    >
      <LoaderCircle
        aria-hidden="true"
        className="size-8 animate-spin text-primary"
      />
      <p className="text-base font-medium text-muted-foreground">{message}</p>
    </div>
  );
}
