import { z } from "zod";
import superjson from "superjson";
import { User } from "../../helpers/User";

export const schema = z.object({
  userId: z.number().int().positive(),
  role: z.enum(["customer", "partner", "admin"]),
});

export type OutputType = { user: User & { createdAt: Date | null } };

export const postUpdateUserRole = async (
  body: z.infer<typeof schema>,
  init?: RequestInit
): Promise<OutputType> => {
  const result = await fetch("/_api/admin/update_user_role", {
    method: "POST",
    credentials: "include",
    body: superjson.stringify(schema.parse(body)),
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = superjson.parse<OutputType | { message: string }>(await result.text());
  if (!result.ok || !("user" in data)) {
    throw new Error("message" in data ? data.message : "Unable to update role");
  }
  return data;
};
