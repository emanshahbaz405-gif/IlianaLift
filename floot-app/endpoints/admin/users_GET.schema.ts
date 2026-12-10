import superjson from "superjson";
import { User } from "../../helpers/User";

export type AdminUser = User & { createdAt: Date | null };
export type OutputType = { users: AdminUser[] };

export const getAdminUsers = async (init?: RequestInit): Promise<OutputType> => {
  const result = await fetch("/_api/admin/users", {
    method: "GET",
    credentials: "include",
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = superjson.parse<OutputType | { message: string }>(await result.text());
  if (!result.ok || !("users" in data)) {
    throw new Error("message" in data ? data.message : "Unable to load users");
  }
  return data;
};
