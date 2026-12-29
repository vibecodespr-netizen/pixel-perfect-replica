import { getResource, type ResourceKey } from "./admin-resources";

export type Role = "admin" | "staff";
export interface Me {
  roles: Role[];
  isAdmin: boolean;
  isStaff: boolean;
}
export interface Actor {
  userId: string;
  isAdmin: boolean;
}

/** Lists only admins may read. */
export const ADMIN_READ: ResourceKey[] = ["invitations", "audit"];

/** May this role add, change or delete entries here? Staff may only edit stock and handle requests. */
export function canAction(isAdmin: boolean, key: ResourceKey, action: "create" | "update" | "delete"): boolean {
  if (isAdmin) return true;
  if (getResource(key).adminOnly) return false;
  return !(key === "inventory" && action !== "update");
}

export function canWrite(actor: Actor, key: ResourceKey, action: "create" | "update" | "delete"): boolean {
  return canAction(actor.isAdmin, key, action);
}
