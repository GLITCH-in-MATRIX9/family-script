import { passwordStrength } from "@/lib/auth/password-strength";
import { auth } from "@/lib/auth/server";

const proxy = auth.handler();

type CatchAllRouteContext = {
  params: Promise<{ all: string[] }>;
};

const adaptRouteParams = async (params: Promise<{ all: string[] }>) => ({
  path: (await params).all,
});

export const GET = async (
  request: Request,
  context: CatchAllRouteContext,
) => {
  return proxy.GET(request, {
    params: adaptRouteParams(context.params),
  });
};

export const POST = async (
  request: Request,
  context: CatchAllRouteContext,
) => {
  const path = (await context.params).all.join("/");
  if (["sign-up/email", "change-password", "reset-password", "set-password"].includes(path)) {
    const body = await request.clone().json().catch(() => null);
    const password = path === "sign-up/email" ? body?.password : body?.newPassword;
    if (typeof password !== "string") {
      return Response.json({ message: "Password required." }, { status: 400 });
    }
    const user = path === "change-password" || path === "set-password"
      ? (await auth.getSession()).data?.user
      : undefined;
    const { hint } = passwordStrength(password, {
      name: user?.name ?? (typeof body.name === "string" ? body.name : undefined),
      email: user?.email ?? (typeof body.email === "string" ? body.email : undefined),
      currentPassword: body.currentPassword,
    });
    if (hint) return Response.json({ message: hint }, { status: 400 });
  }
  return proxy.POST(request, {
    params: adaptRouteParams(context.params),
  });
};

export const PUT = async (
  request: Request,
  context: CatchAllRouteContext,
) => {
  return proxy.PUT(request, {
    params: adaptRouteParams(context.params),
  });
};

export const PATCH = async (
  request: Request,
  context: CatchAllRouteContext,
) => {
  return proxy.PATCH(request, {
    params: adaptRouteParams(context.params),
  });
};

export const DELETE = async (
  request: Request,
  context: CatchAllRouteContext,
) => {
  return proxy.DELETE(request, {
    params: adaptRouteParams(context.params),
  });
};