"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/components/providers/auth-provider";
import { useUsers } from "@/hooks/use-users";
import { useProjects } from "@/hooks/use-projects";
import { isAdminEmail } from "@/config/admin";
import { updateUserProfile, deleteUserProfile } from "@/services/user-service";
import { deleteProjectListing } from "@/services/project-service";

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { users, loading: usersLoading, error: usersError } = useUsers();
  const { projects, loading: projectsLoading, error: projectsError } = useProjects();

  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [busyProjectId, setBusyProjectId] = useState<string | null>(null);

  const isAdmin = useMemo(() => (user?.email ? isAdminEmail(user.email) : false), [user?.email]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/sign-in");
      return;
    }
    if (!isAdmin) {
      router.replace("/dashboard");
    }
  }, [authLoading, user, isAdmin, router]);

  const metrics = useMemo(() => {
    const roleCounts = users.reduce(
      (acc, profile) => {
        acc.total += 1;
        acc.byRole[profile.role] = (acc.byRole[profile.role] ?? 0) + 1;
        return acc;
      },
      { total: 0, byRole: {} as Record<string, number> }
    );

    const totalContactReveals = projects.reduce((sum, project) => sum + (project.contactRevealCount ?? 0), 0);

    return {
      totalUsers: roleCounts.total,
      totalProjects: projects.length,
      totalContactReveals,
      roleCounts: roleCounts.byRole,
    };
  }, [users, projects]);

  const handleToggleVerification = async (uid: string, currentValue: boolean | undefined) => {
    setBusyUserId(uid);
    setActionError(null);
    setMessage(null);
    try {
      await updateUserProfile(uid, { isVerified: !currentValue });
      setMessage(`User ${!currentValue ? "marked as" : "removed from"} verified.`);
    } catch (error) {
      console.error(error);
      setActionError("Failed to update verification status.");
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDeleteUser = async (uid: string) => {
    if (!window.confirm("Delete this user profile? This cannot be undone.")) return;
    setBusyUserId(uid);
    setActionError(null);
    setMessage(null);
    try {
      await deleteUserProfile(uid);
      setMessage("User profile deleted.");
    } catch (error) {
      console.error(error);
      setActionError("Failed to delete user profile.");
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!window.confirm("Delete this project listing? This cannot be undone.")) return;
    setBusyProjectId(projectId);
    setActionError(null);
    setMessage(null);
    try {
      await deleteProjectListing(projectId);
      setMessage("Project listing deleted.");
    } catch (error) {
      console.error(error);
      setActionError("Failed to delete project.");
    } finally {
      setBusyProjectId(null);
    }
  };

  if (authLoading || !user || !isAdmin) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-500">
        Checking admin permissions...
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 py-12">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold text-slate-900">Admin control panel</h1>
        <p className="text-sm text-slate-600">
          Review user activity, moderate listings, and track BuildLink&apos;s early traction.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs uppercase text-slate-500">Total users</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{metrics.totalUsers}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs uppercase text-slate-500">Projects posted</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{metrics.totalProjects}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs uppercase text-slate-500">Contact reveals</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{metrics.totalContactReveals}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs uppercase text-slate-500">Role breakdown</p>
          <ul className="mt-2 space-y-1 text-sm text-slate-600">
            <li>Clients: {metrics.roleCounts.client ?? 0}</li>
            <li>Contractors: {metrics.roleCounts.contractor ?? 0}</li>
            <li>Designers: {metrics.roleCounts.designer ?? 0}</li>
          </ul>
        </div>
      </section>

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div>
      ) : null}
      {actionError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{actionError}</div>
      ) : null}

      <section className="rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Users</h2>
            <p className="text-sm text-slate-500">Manage verification and remove spam accounts.</p>
          </div>
          {usersLoading ? <span className="text-xs text-slate-500">Loading users...</span> : null}
        </div>

        {usersError ? (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{usersError}</div>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">City</th>
                  <th className="py-2 pr-4">Phone</th>
                  <th className="py-2 pr-4">Verified</th>
                  <th className="py-2 pr-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((profile) => (
                  <tr key={profile.uid}>
                    <td className="py-2 pr-4 font-medium text-slate-900">{profile.name ?? profile.email}</td>
                    <td className="py-2 pr-4 text-slate-600">{profile.role}</td>
                    <td className="py-2 pr-4 text-slate-600">{profile.city ?? "-"}</td>
                    <td className="py-2 pr-4 text-slate-600">{profile.phone ?? "-"}</td>
                    <td className="py-2 pr-4 text-slate-600">{profile.isVerified ? "Yes" : "No"}</td>
                    <td className="flex gap-2 py-2 pr-4 text-xs">
                      <button
                        type="button"
                        className="rounded-lg border border-slate-200 px-3 py-1 font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
                        onClick={() => handleToggleVerification(profile.uid, profile.isVerified)}
                        disabled={busyUserId === profile.uid}
                      >
                        {busyUserId === profile.uid ? "Updating..." : profile.isVerified ? "Remove verify" : "Verify"}
                      </button>
                      <button
                        type="button"
                        className="rounded-lg border border-red-200 px-3 py-1 font-medium text-red-600 transition hover:border-red-300"
                        onClick={() => handleDeleteUser(profile.uid)}
                        disabled={busyUserId === profile.uid}
                      >
                        {busyUserId === profile.uid ? "Removing..." : "Delete"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Projects</h2>
            <p className="text-sm text-slate-500">Remove spam listings and track contact activity.</p>
          </div>
          {projectsLoading ? <span className="text-xs text-slate-500">Loading projects...</span> : null}
        </div>

        {projectsError ? (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{projectsError}</div>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Title</th>
                  <th className="py-2 pr-4">Location</th>
                  <th className="py-2 pr-4">Budget</th>
                  <th className="py-2 pr-4">Posted</th>
                  <th className="py-2 pr-4">Reveals</th>
                  <th className="py-2 pr-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projects.map((project) => (
                  <tr key={project.id}>
                    <td className="py-2 pr-4 font-medium text-slate-900">{project.title}</td>
                    <td className="py-2 pr-4 text-slate-600">{project.location}</td>
                    <td className="py-2 pr-4 text-slate-600">{project.budget}</td>
                    <td className="py-2 pr-4 text-slate-600">
                      {new Date(project.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                    </td>
                    <td className="py-2 pr-4 text-slate-600">{project.contactRevealCount}</td>
                    <td className="py-2 pr-4 text-xs">
                      <button
                        type="button"
                        className="rounded-lg border border-red-200 px-3 py-1 font-medium text-red-600 transition hover:border-red-300"
                        onClick={() => handleDeleteProject(project.id)}
                        disabled={busyProjectId === project.id}
                      >
                        {busyProjectId === project.id ? "Removing..." : "Delete"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
