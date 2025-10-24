"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { signOut } from "firebase/auth";

import { useAuth } from "@/components/providers/auth-provider";
import { auth } from "@/lib/firebase";
import { isAdminEmail } from "@/config/admin";
const roleCopy: Record<
  string,
  {
    title: string;
    description: string;
    cta: { href: string; label: string } | null;
  }
> = {
  client: {
    title: "Post a project",
    description: "Share your construction need and start receiving calls from trusted professionals.",
    cta: { href: "/dashboard/post-project", label: "Create a project" },
  },
  contractor: {
    title: "Explore new opportunities",
    description: "Browse client needs and reach out instantly when a project matches your expertise.",
    cta: { href: "/projects", label: "Browse projects" },
  },
  designer: {
    title: "Connect with clients",
    description: "Discover design-focused projects and showcase your services to potential clients.",
    cta: { href: "/projects", label: "Browse projects" },
  },
};

const roleActions: Record<
  string,
  { href: string; label: string; description: string }[]
> = {
  client: [
    {
      href: "/dashboard/post-project",
      label: "Post a new project",
      description: "Let contractors and designers know what you need.",
    },
  ],
  contractor: [
    {
      href: "/projects",
      label: "Browse live projects",
      description: "Find fresh opportunities from BuildLink clients.",
    },
    {
      href: "/dashboard/portfolio",
      label: "Manage your portfolio",
      description: "Add case studies so clients can assess your work.",
    },
  ],
  designer: [
    {
      href: "/projects",
      label: "Discover new briefs",
      description: "See client requests suited to your expertise.",
    },
    {
      href: "/dashboard/portfolio",
      label: "Manage your portfolio",
      description: "Showcase designs and prove your track record.",
    },
  ],
  supplier: [
    {
      href: "/dashboard",
      label: "Coming soon",
      description: "Supplier tools launch in Phase 2 rollout.",
    },
  ],
  agent: [
    {
      href: "/dashboard",
      label: "Coming soon",
      description: "Agent opportunities unlock later in Phase 2.",
    },
  ],
};

export default function DashboardPage() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();

  useEffect(() => {
    if (!loading && (!user || !profile)) {
      router.replace("/sign-in");
    }
  }, [user, profile, loading, router]);

  useEffect(() => {
    if (!loading && profile && !profile.profileCompleted) {
      router.replace("/complete-profile");
    }
  }, [profile, loading, router]);

  if (loading || !profile) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-500">
        Loading your dashboard...
      </div>
    );
  }

  const welcomeName = profile.name || profile.email;
  const adminAccess = user?.email ? isAdminEmail(user.email) : false;
  const ctaContent = roleCopy[profile.role] ?? null;
  const quickActions = roleActions[profile.role] ?? [];

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10 py-12">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">Welcome back</p>
          <h1 className="text-3xl font-semibold text-slate-900">Hi, {welcomeName}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {adminAccess ? (
            <Link
              href="/dashboard/admin"
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
            >
              Admin panel
            </Link>
          ) : null}
          <button
            onClick={() => signOut(auth)}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
          >
            Sign out
          </button>
        </div>
      </header>

      {ctaContent ? (
        <section className="rounded-2xl bg-slate-900 p-6 text-white shadow-sm">
          <h2 className="text-xl font-semibold">{ctaContent.title}</h2>
          <p className="mt-2 text-sm text-slate-200">{ctaContent.description}</p>
          {ctaContent.cta ? (
            <Link
              href={ctaContent.cta.href}
              className="mt-4 inline-flex items-center justify-center rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-900 transition hover:bg-slate-100"
            >
              {ctaContent.cta.label}
            </Link>
          ) : null}
        </section>
      ) : null}

      {quickActions.length ? (
        <section className="grid gap-4 sm:grid-cols-2">
          {quickActions.map((action) => (
            <article key={action.href} className="rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-base font-semibold text-slate-900">{action.label}</h3>
              <p className="mt-2 text-sm text-slate-600">{action.description}</p>
              <Link
                href={action.href}
                className="mt-4 inline-flex items-center text-sm font-medium text-slate-900 underline underline-offset-4 hover:text-slate-600"
              >
                Go now →
              </Link>
            </article>
          ))}
        </section>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2">
        <article className="rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">Next steps</h3>
          <ul className="mt-4 space-y-2 text-sm text-slate-600">
            <li>• Keep your contact information up to date.</li>
            <li>• Share BuildLink with partners you trust to grow the network.</li>
            <li>• Give us feedback so we can keep improving.</li>
          </ul>
        </article>

        <article className="rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">Need help?</h3>
          <p className="mt-3 text-sm text-slate-600">
            Reach out to the BuildLink team on WhatsApp at <strong>+977-9800000000</strong> or email
            support@buildlink.app.
          </p>
        </article>
      </section>
    </div>
  );
}
