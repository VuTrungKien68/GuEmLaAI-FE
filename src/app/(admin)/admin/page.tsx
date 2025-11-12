"use client";

import React, { useEffect, useState } from "react";
import {
    Users,
    Shirt,
    Package,
    TrendingUp,
    Shield,
    Edit,
    RefreshCw,
} from "lucide-react";
import { useAdminAuth } from "../../hooks/useAdminAuth";
import { getAllUsers, getDashboardStats, updateUserRole } from "../../lib/api/admin";
import { AdminUser, DashboardStats, UserRole } from "../../types/admin";

export default function AdminDashboard() {
    const { isAdmin: isUserAdmin, user } = useAdminAuth();
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
    const [showRoleModal, setShowRoleModal] = useState(false);
    const [updatingRole, setUpdatingRole] = useState(false);

    useEffect(() => {
        if (user?.accessToken && isUserAdmin) {
            loadDashboardData();
        }
    }, [user, isUserAdmin]);

    const loadDashboardData = async () => {
        if (!user?.accessToken) return;

        setLoading(true);
        setError(null);

        try {
            const [statsData, usersData] = await Promise.all([
                getDashboardStats(user.accessToken),
                getAllUsers(user.accessToken),
            ]);

            setStats(statsData);
            setUsers(usersData);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load dashboard data');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateRole = async (newRole: number) => {
        if (!user?.accessToken || !selectedUser) return;

        setUpdatingRole(true);
        try {
            await updateUserRole(user.accessToken, selectedUser.id, newRole);

            // Update local state
            setUsers(users.map(u =>
                u.id === selectedUser.id ? { ...u, role: newRole } : u
            ));

            setShowRoleModal(false);
            setSelectedUser(null);
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Failed to update role');
        } finally {
            setUpdatingRole(false);
        }
    };

    const openRoleModal = (user: AdminUser) => {
        setSelectedUser(user);
        setShowRoleModal(true);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-base-100 flex items-center justify-center">
                <div className="text-center">
                    <div className="loading loading-spinner loading-lg text-accent"></div>
                    <p className="text-base-content/60 mt-4">Loading admin dashboard...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-base-100 flex items-center justify-center p-4">
                <div className="alert alert-error max-w-md">
                    <Shield className="w-6 h-6" />
                    <div>
                        <h3 className="font-bold">Access Error</h3>
                        <div className="text-sm">{error}</div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-base-100">
            {/* Header */}
            <div className="bg-gradient-to-r from-accent to-info text-accent-content">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="w-16 h-16 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center">
                                <Shield className="w-8 h-8" />
                            </div>
                            <div>
                                <h1 className="text-3xl font-bold">Admin Dashboard</h1>
                                <p className="text-accent-content/80">
                                    Welcome back, {user?.displayName}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={loadDashboardData}
                            className="btn btn-circle btn-ghost"
                            title="Refresh data"
                        >
                            <RefreshCw className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    {/* Total Users */}
                    <div className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border border-base-300 rounded-2xl p-6">
                        <div className="flex items-center justify-between mb-4">
                            <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center">
                                <Users className="w-6 h-6 text-white" />
                            </div>
                            <TrendingUp className="w-5 h-5 text-blue-500" />
                        </div>
                        <p className="text-base-content/60 text-sm mb-1">Total Users</p>
                        <p className="text-3xl font-bold text-base-content">
                            {stats?.totalUsers.toLocaleString()}
                        </p>
                    </div>

                    {/* Total Items */}
                    <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-base-300 rounded-2xl p-6">
                        <div className="flex items-center justify-between mb-4">
                            <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center">
                                <Package className="w-6 h-6 text-white" />
                            </div>
                            <TrendingUp className="w-5 h-5 text-purple-500" />
                        </div>
                        <p className="text-base-content/60 text-sm mb-1">Total Items</p>
                        <p className="text-3xl font-bold text-base-content">
                            {stats?.totalItems.toLocaleString()}
                        </p>
                    </div>

                    {/* Total Outfits */}
                    <div className="bg-gradient-to-br from-orange-500/10 to-red-500/10 border border-base-300 rounded-2xl p-6">
                        <div className="flex items-center justify-between mb-4">
                            <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center">
                                <Shirt className="w-6 h-6 text-white" />
                            </div>
                            <TrendingUp className="w-5 h-5 text-orange-500" />
                        </div>
                        <p className="text-base-content/60 text-sm mb-1">Total Outfits</p>
                        <p className="text-3xl font-bold text-base-content">
                            {stats?.totalOutfits.toLocaleString()}
                        </p>
                    </div>
                </div>

                {/* Users Table */}
                <div className="bg-base-200 border border-base-300 rounded-2xl overflow-hidden">
                    <div className="px-6 py-4 border-b border-base-300">
                        <h2 className="text-xl font-bold text-base-content">All Users</h2>
                        <p className="text-sm text-base-content/60">
                            Manage user accounts and roles
                        </p>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Created</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map((user) => (
                                    <tr key={user.id} className="hover">
                                        <td className="font-mono text-sm">{user.id}</td>
                                        <td className="font-medium">{user.displayName}</td>
                                        <td className="text-base-content/60">{user.email}</td>
                                        <td>
                                            <span
                                                className={`badge ${user.role === UserRole.Admin
                                                    ? 'badge-accent'
                                                    : 'badge-ghost'
                                                    }`}
                                            >
                                                {user.role === UserRole.Admin ? 'Admin' : 'User'}
                                            </span>
                                        </td>
                                        <td className="text-sm text-base-content/60">
                                            {new Date(user.createDate).toLocaleDateString()}
                                        </td>
                                        <td>
                                            <button
                                                onClick={() => openRoleModal(user)}
                                                className="btn btn-ghost btn-sm gap-2"
                                            >
                                                <Edit className="w-4 h-4" />
                                                Edit Role
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Update Role Modal */}
            {showRoleModal && selectedUser && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-base-100 rounded-3xl max-w-md w-full shadow-2xl border border-base-300">
                        <div className="px-6 py-5 border-b border-base-300">
                            <h3 className="text-2xl font-bold text-base-content">
                                Update User Role
                            </h3>
                            <p className="text-sm text-base-content/60 mt-1">
                                {selectedUser.displayName} ({selectedUser.email})
                            </p>
                        </div>

                        <div className="p-6 space-y-4">
                            <div className="form-control">
                                <label className="label">
                                    <span className="label-text font-medium">Select Role</span>
                                </label>
                                <div className="space-y-3">
                                    <button
                                        onClick={() => handleUpdateRole(UserRole.User)}
                                        disabled={updatingRole}
                                        className={`w-full btn ${selectedUser.role === UserRole.User
                                                ? 'btn-accent'
                                                : 'btn-outline'
                                            }`}
                                    >
                                        <Users className="w-5 h-5" />
                                        User (Role 3)  
                                    </button>
                                    <button
                                        onClick={() => handleUpdateRole(UserRole.Admin)}
                                        disabled={updatingRole}
                                        className={`w-full btn ${selectedUser.role === UserRole.Admin
                                                ? 'btn-accent'
                                                : 'btn-outline'
                                            }`}
                                    >
                                        <Shield className="w-5 h-5" />
                                        Admin (Role 1)
                                    </button>
                                </div>
                            </div>

                            <div className="alert alert-warning">
                                <Shield className="w-5 h-5" />
                                <span className="text-sm">
                                    Changing user role will affect their access permissions
                                </span>
                            </div>
                        </div>

                        <div className="px-6 py-4 border-t border-base-300 flex gap-3">
                            <button
                                onClick={() => {
                                    setShowRoleModal(false);
                                    setSelectedUser(null);
                                }}
                                disabled={updatingRole}
                                className="btn btn-ghost flex-1"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}