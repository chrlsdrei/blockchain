import { createClient } from "@supabase/supabase-js";
import { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { getSupabasePublicConfig } from "@/lib/supabase-config";

function getBearerToken(request: Request) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  return authorization.slice("Bearer ".length).trim();
}

function createSupabaseServerClient() {
  const { supabaseUrl, supabaseKey } = getSupabasePublicConfig();

  if (!supabaseUrl || !supabaseKey) {
    return null;
  }

  return createClient(supabaseUrl, supabaseKey);
}

export async function getCurrentUser(request: Request) {
  const token = getBearerToken(request);
  const supabase = createSupabaseServerClient();

  if (!token || !supabase) {
    return null;
  }

  const { data, error } = await supabase.auth.getUser(token);
  const authUser = data.user;

  if (error || !authUser?.email) {
    return null;
  }

  return prisma.user.upsert({
    where: { email: authUser.email },
    create: {
      email: authUser.email,
      name:
        (authUser.user_metadata?.name as string | undefined) ??
        (authUser.user_metadata?.full_name as string | undefined) ??
        authUser.email,
      role: Role.VOTER,
    },
    update: {
      name:
        (authUser.user_metadata?.name as string | undefined) ??
        (authUser.user_metadata?.full_name as string | undefined) ??
        authUser.email,
    },
  });
}

export async function requireAdmin(request: Request) {
  const user = await getCurrentUser(request);

  if (!user) {
    return { user: null, error: "Authentication required.", status: 401 };
  }

  if (user.role !== Role.ADMIN) {
    return { user: null, error: "Admin role required.", status: 403 };
  }

  return { user, error: null, status: 200 };
}
