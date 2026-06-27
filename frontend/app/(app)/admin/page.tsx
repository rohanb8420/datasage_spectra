"use client";
import { useQuery } from "@tanstack/react-query";
import { adminApi } from "@/lib/api";
import { formatDate, initials, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, UserPlus, Shield, CheckCircle, XCircle } from "lucide-react";
import { useState } from "react";
import type { User } from "@/types";

const ROLE_COLORS: Record<string, string> = {
  ceo: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  coo: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  head_of_procurement: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  buyer: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  head_of_sales: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  sales_executive: "bg-teal-500/10 text-teal-400 border-teal-500/20",
  finance_manager: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
  operations_manager: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
  admin: "bg-red-500/10 text-red-400 border-red-500/20",
};

const ROLE_PERMISSIONS: Record<string, string[]> = {
  ceo: ["Dashboard", "Procurement", "Sales", "Customers", "Vendors", "Products", "Forecasting", "AI Analyst", "Reports", "Administration"],
  coo: ["Dashboard", "Procurement", "Sales", "Customers", "Vendors", "Products", "Forecasting", "Reports"],
  head_of_procurement: ["Dashboard", "Procurement", "Vendors", "Products", "Reports"],
  buyer: ["Procurement", "Vendors", "Products"],
  head_of_sales: ["Dashboard", "Sales", "Customers", "Products", "Reports"],
  sales_executive: ["Sales", "Customers", "Products"],
  finance_manager: ["Dashboard", "Reports", "Customers"],
  operations_manager: ["Dashboard", "Procurement", "Products", "Forecasting"],
  admin: ["Dashboard", "Procurement", "Sales", "Customers", "Vendors", "Products", "Forecasting", "AI Analyst", "Reports", "Administration"],
};

function RoleBadge({ role }: { role: string }) {
  const label = role.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
  return (
    <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-2xs font-medium border", ROLE_COLORS[role] || "bg-bg-elevated text-text-secondary border-border")}>
      <Shield className="h-2.5 w-2.5" />
      {label}
    </span>
  );
}

function Avatar({ name, email }: { name: string; email: string }) {
  const initls = initials(name);
  const colors = ["bg-blue-500/20 text-blue-400", "bg-purple-500/20 text-purple-400", "bg-emerald-500/20 text-emerald-400", "bg-orange-500/20 text-orange-400"];
  const color = colors[name.charCodeAt(0) % colors.length];
  return (
    <div className="flex items-center gap-2.5">
      <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold", color)}>
        {initls}
      </div>
      <div>
        <p className="text-xs font-medium text-text-primary">{name}</p>
        <p className="text-2xs text-muted-foreground">{email}</p>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("users");
  const [selectedRole, setSelectedRole] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => adminApi.users(),
  });

  const { data: rolesData } = useQuery({
    queryKey: ["admin-roles"],
    queryFn: () => adminApi.roles(),
  });

  const users: User[] = (data as User[]) || [];
  const roles: any[] = (rolesData as any[]) || [];

  const filteredUsers = users.filter(u =>
    !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Administration</h1>
          <p className="text-xs text-muted-foreground mt-0.5">User management and role-based access control</p>
        </div>
        <div className="flex items-center gap-2">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="users">Users</TabsTrigger>
              <TabsTrigger value="roles">Roles & Permissions</TabsTrigger>
            </TabsList>
          </Tabs>
          {tab === "users" && (
            <Button size="sm">
              <UserPlus className="h-3.5 w-3.5 mr-1.5" />
              Add User
            </Button>
          )}
        </div>
      </div>

      {tab === "users" && (
        <>
          <div className="flex items-center gap-2">
            <Input placeholder="Search users..." value={search} onChange={e => setSearch(e.target.value)} icon={<Search className="h-3.5 w-3.5" />} className="w-64" />
            <p className="text-xs text-muted-foreground ml-auto">{filteredUsers.length} users</p>
          </div>

          <div className="bg-bg-surface border border-border rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="border-b border-border">
                <tr>{["User", "Role", "Department", "Status", "Last Active", ""].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left text-2xs font-medium text-muted-foreground uppercase tracking-wide">{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i} className="border-b border-border">
                      {Array.from({ length: 6 }).map((_, j) => <td key={j} className="px-4 py-3"><Skeleton className="h-3.5 w-20" /></td>)}
                    </tr>
                  ))
                ) : (
                  filteredUsers.map(u => (
                    <tr key={u.id} className="border-b border-border last:border-0 hover:bg-bg-elevated transition-colors">
                      <td className="px-4 py-3"><Avatar name={u.name} email={u.email} /></td>
                      <td className="px-4 py-3"><RoleBadge role={u.role} /></td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{u.department || "—"}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          {u.is_active !== false
                            ? <><CheckCircle className="h-3.5 w-3.5 text-emerald-400" /><span className="text-xs text-emerald-400">Active</span></>
                            : <><XCircle className="h-3.5 w-3.5 text-red-400" /><span className="text-xs text-red-400">Inactive</span></>
                          }
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{u.last_login ? formatDate(u.last_login) : "—"}</td>
                      <td className="px-4 py-3">
                        <Button size="sm" variant="ghost">Edit</Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "roles" && (
        <div className="grid grid-cols-4 gap-4">
          {/* Role list */}
          <div className="col-span-1 space-y-2">
            <p className="text-xs text-muted-foreground mb-2">Select a role to view permissions</p>
            {Object.keys(ROLE_PERMISSIONS).map(role => {
              const count = users.filter(u => u.role === role).length;
              return (
                <button
                  key={role}
                  className={cn("w-full text-left p-3 rounded-lg border transition-colors", selectedRole === role ? "border-accent/50 bg-bg-elevated" : "border-border bg-bg-surface hover:bg-bg-elevated")}
                  onClick={() => setSelectedRole(role)}
                >
                  <div className="flex items-center justify-between">
                    <RoleBadge role={role} />
                    <span className="text-2xs text-muted-foreground">{count}u</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Permission matrix */}
          <div className="col-span-3 bg-bg-surface border border-border rounded-lg p-5">
            {selectedRole ? (
              <>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <RoleBadge role={selectedRole} />
                    <p className="text-xs text-muted-foreground mt-1">
                      {users.filter(u => u.role === selectedRole).length} user(s) with this role
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-5">
                  {["Dashboard", "Procurement", "Sales", "Customers", "Vendors", "Products", "Forecasting", "AI Analyst", "Reports", "Administration"].map(module => {
                    const allowed = ROLE_PERMISSIONS[selectedRole]?.includes(module);
                    return (
                      <div key={module} className={cn("flex items-center justify-between p-3 rounded-lg border", allowed ? "border-emerald-500/20 bg-emerald-500/5" : "border-border bg-bg-elevated")}>
                        <p className={cn("text-xs font-medium", allowed ? "text-text-primary" : "text-muted-foreground")}>{module}</p>
                        {allowed
                          ? <CheckCircle className="h-4 w-4 text-emerald-400" />
                          : <XCircle className="h-4 w-4 text-muted-foreground/40" />
                        }
                      </div>
                    );
                  })}
                </div>

                <div>
                  <p className="text-xs font-medium text-text-primary mb-3">Users in this role</p>
                  <div className="space-y-2">
                    {users.filter(u => u.role === selectedRole).map(u => (
                      <div key={u.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-bg-elevated">
                        <Avatar name={u.name} email={u.email} />
                        <span className="text-xs text-muted-foreground ml-auto">{u.location || "Dhaka"}</span>
                      </div>
                    ))}
                    {users.filter(u => u.role === selectedRole).length === 0 && (
                      <p className="text-xs text-muted-foreground">No users with this role</p>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="h-full flex items-center justify-center">
                <div className="text-center">
                  <Shield className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm font-medium text-text-primary mb-1">Select a role</p>
                  <p className="text-xs text-muted-foreground">Click a role on the left to view its permissions and assigned users.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
