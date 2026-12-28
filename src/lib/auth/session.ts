import { auth } from "./server";
import { prisma } from "@/config/database";

function databaseHost() {
  const url = process.env.DATABASE_URL;
  if (!url) return "unset";
  try {
    return new URL(url).hostname;
  } catch {
    return "invalid";
  }
}

export async function getSession() {
  try {
    const { data, error } = await auth.getSession();

    if (error) {
      console.error(
        `[auth.session] Neon Auth session lookup failed (${error.status} ${error.code}).`,
      );
      return null;
    }

    if (!data?.user || !data.session) {
      return null;
    }

    if (!data.user.emailVerified) {
      return null;
    }

    // Managed Auth IDs differ from legacy app IDs, so link only verified identities by email.
    const appEmail = data.user.email.toLowerCase();
    const appUsers = await prisma.user.findMany({
      where: { email: { equals: appEmail, mode: "insensitive" } },
      select: {
        id: true,
        role: true,
        status: true,
        deletedAt: true,
        emailVerified: true,
      },
      take: 2,
    });

    if (appUsers.length > 1) {
      console.error(
        "[auth.session] Multiple app users match a verified Neon Auth email.",
      );
      return null;
    }

    let appUser = appUsers[0];

    const newlyVerified = !appUser?.emailVerified;
    if (!appUser) {
      appUser = await prisma.user.upsert({
        where: { email: appEmail },
        update: {},
        create: {
          id: data.user.id,
          email: appEmail,
          emailVerified: data.user.emailVerified,
          name: data.user.name,
          avatarUrl: data.user.image,
        },
        select: {
          id: true,
          role: true,
          status: true,
          deletedAt: true,
          emailVerified: true,
        },
      });
    } else if (!appUser.emailVerified) {
      appUser = await prisma.user.update({
        where: { id: appUser.id },
        data: { emailVerified: true },
        select: {
          id: true,
          role: true,
          status: true,
          deletedAt: true,
          emailVerified: true,
        },
      });
    }

    if (appUser.deletedAt || appUser.status !== "ACTIVE") {
      return null;
    }

    if (newlyVerified) {
      await notifyInviters(appEmail, appUser.id).catch(() => {
        console.error("Could not notify family tree inviters.");
      });
    }

    return {
      ...data,
      user: {
        ...data.user,
        id: appUser.id,
        role: appUser.role,
      },
    };
  } catch (error) {
    if (error instanceof Error && error.name === "PrismaClientInitializationError") {
      // Identify the failing runtime without logging a connection string.
      console.error("[auth.database] " + JSON.stringify({
        error: error.name,
        environment: process.env.VERCEL_ENV ?? "unknown",
        branch: process.env.VERCEL_GIT_COMMIT_REF ?? "unknown",
        deployment: process.env.VERCEL_URL ?? "unknown",
        databaseHost: databaseHost(),
      }));
    } else {
      console.error("Failed to retrieve auth session:", error);
    }
    return null;
  }
}
async function notifyInviters(email: string, userId: string) {
  const pending = await prisma.invitation.findMany({
    where: {
      email: { equals: email, mode: "insensitive" },
      invitedUserId: null, invitedById: { not: userId },
      kind: "TREE_MEMBER", status: "PENDING", expiresAt: { gt: new Date() }, revokedAt: null,
      tree: { deletedAt: null, isArchived: false },
    },
    select: { id: true, invitedById: true, treeId: true, tree: { select: { name: true } } },
  });
  if (!pending.length) return;
  await prisma.notification.createMany({
    skipDuplicates: true,
    data: pending.map(invite => ({
      id: "joined-" + invite.id,
      userId: invite.invitedById,
      type: "INVITATION" as const,
      title: email + " joined FamilyScript",
      message: "Your invitation to " + invite.tree.name + " was sent to this address. They can now respond from their dashboard.",
      entityType: "TREE_SIGNUP",
      entityId: invite.treeId,
    })),
  });
}
