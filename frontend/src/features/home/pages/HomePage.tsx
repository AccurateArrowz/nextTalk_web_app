import { useEffect, useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getSocket } from "@/lib/socket/socket-client";
import { Spinner } from "@/components/ui/Spinner";
import { Link, Navigate } from "react-router-dom";
import { PATHS } from "@/routes/paths";

export function HomePage() {
  const { user, isLoading } = useAuth();
  const [isSocketConnected, setIsSocketConnected] = useState(false);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    setIsSocketConnected(socket.connected);
    const handleConnect = () => setIsSocketConnected(true);
    const handleDisconnect = () => setIsSocketConnected(false);

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
    };
  }, []);

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center" role="status" aria-live="polite">
        <Spinner />
        <span className="sr-only">Checking your session…</span>
      </div>
    );
  }

  if (user) {
    const redirectPath = user.role === "platformAdmin" ? PATHS.admin : PATHS.conversations;
    return <Navigate to={redirectPath} replace />;
  }

  return (
      <main className="min-h-screen bg-secondary text-slate-900">
        <div
          className="pointer-events-none fixed inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
  
        <header className="relative z-10 border-b border-primary/20 bg-white/50 backdrop-blur-md px-6 py-4">
          <div className="mx-auto max-w-6xl flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary shadow-md shadow-primary/20">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-4 h-4 text-white"
                >
                  <path d="M4.913 2.658c2.075-.27 4.19-.408 6.337-.408 2.147 0 4.262.139 6.337.408 1.922.25 3.291 1.861 3.405 3.727a4.403 4.403 0 0 0-1.032-.211 50.89 50.89 0 0 0-8.42 0c-2.358.196-4.04 2.19-4.04 4.434v4.286a4.47 4.47 0 0 0 2.433 3.984L7.28 21.53A.75.75 0 0 1 6 21v-4.03a48.527 48.527 0 0 1-1.087-.128C2.905 16.58 1.5 14.833 1.5 12.862V6.638c0-1.97 1.405-3.718 3.413-3.979Z" />
                  <path d="M15.75 7.5c-1.376 0-2.739.057-4.086.169C10.124 7.797 9 9.103 9 10.609v4.285c0 1.507 1.128 2.814 2.67 2.94 1.243.102 2.5.157 3.768.165l2.782 2.781a.75.75 0 0 0 1.28-.53v-2.39l.33-.026c1.542-.125 2.67-1.433 2.67-2.94v-4.286c0-1.505-1.125-2.811-2.664-2.94A49.392 49.392 0 0 0 15.75 7.5Z" />
                </svg>
              </span>
              <span className="text-xl font-bold tracking-tight text-slate-900">
                Nex<span className="text-primary">Talk</span>
              </span>
            </Link>
  
            <nav className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span className={`h-2.5 w-2.5 rounded-full ${isSocketConnected ? "bg-emerald-400" : "bg-slate-500"}`} />
                <span>{isSocketConnected ? "Live" : "Offline"}</span>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  to="/login"
                  className="text-sm font-medium text-slate-700 hover:text-primary transition-colors px-3 py-1.5"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="text-sm font-semibold bg-primary hover:bg-primary/90 text-white px-4 py-1.5 rounded-full transition-all"
                >
                  Sign up
                </Link>
              </div>
            </nav>
          </div>
        </header>
  
        <section className="relative z-10 mx-auto max-w-4xl px-6 py-20 md:py-32 flex flex-col items-start gap-8">
          <div className="rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-sm text-primary font-medium">
            Real-time messaging, your way
          </div>

          <div className="max-w-2xl">
            <h1 className="text-4xl md:text-5xl font-bold text-slate-900 leading-tight">
              Chat with control,<br />
              <span className="text-primary">not compromise</span>
            </h1>

            <p className="mt-6 text-lg md:text-xl text-slate-700 leading-relaxed">
            NexTalk puts you in charge. Choose who can reach you, control what new members see when they join a group, and share files, images, and voice messages instantly — all synced in real time.           
             </p>

            <div className="mt-8 space-y-3 text-slate-600">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span>Privacy-first design—only accept messages from friends or anyone, your choice</span>
              </div>
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span>Group control—admins decide if new members see history or start fresh</span>
              </div>
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span>Share files, images, and voice messages instantly with secure cloud storage</span>
              </div>
              {/* <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div> */}
            </div>
          </div>

          <div className="flex flex-wrap gap-4">
            <Link
              to="/register"
              className="rounded-full bg-primary px-8 py-3 text-sm font-semibold text-white hover:bg-primary/90 shadow-md shadow-primary/25 hover:shadow-lg hover:shadow-primary/30 hover:scale-[1.02] transition-all duration-150"
            >
              Get Started
            </Link>
            <Link
              to="/login"
              className="rounded-full border border-primary/30 px-8 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-primary shadow-sm shadow-slate-200/50 hover:shadow-md hover:shadow-slate-300/50 transition-all duration-150"
            >
              Sign In
            </Link>
          </div>
        </section>
      </main>
    );
}
