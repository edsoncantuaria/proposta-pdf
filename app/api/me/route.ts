import { route } from "@/lib/server/http";

export const runtime = "nodejs";

export const GET = route({}, ({ user }) => ({ user: { id: user.id, name: user.name, email: user.email, role: user.role } }));
