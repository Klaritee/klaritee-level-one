import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { isClerkConfigured } from "@/lib/auth/mode";

/**
 * With Clerk configured, every request passes through Clerk so pages and routes can read the
 * session. Without Clerk (the local default), requests pass straight through.
 */
const clerk = clerkMiddleware();

export default function proxy(...args: Parameters<typeof clerk>) {
  if (!isClerkConfigured()) return NextResponse.next();
  return clerk(...args);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
