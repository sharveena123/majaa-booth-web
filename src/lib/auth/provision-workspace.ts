import { api } from "@/lib/api/client";
import { organizationIdForUser } from "@/lib/auth/organization-id";
import { getSession, setSession } from "@/lib/auth/session";

/**
 * Ensures the subscriber has an organization and stores its id on the session. With the real API
 * the server decides the id (an admin may have invited this email into an existing organization).
 */
export async function provisionSubscriberWorkspace(input: {
  userId: string;
  email: string;
  name: string;
  businessName?: string | undefined;
}): Promise<string> {
  const org = await api.ensureSubscriberOrganization({
    orgId: organizationIdForUser(input.userId),
    name: input.businessName?.trim() || `${input.name}'s business`,
    contactEmail: input.email,
  });

  const session = getSession();
  if (session?.id === input.userId && session.organizationId !== org.id) {
    setSession({ ...session, organizationId: org.id });
  }
  return org.id;
}
