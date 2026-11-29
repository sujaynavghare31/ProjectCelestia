import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// Laptop (local) mode runs without the Clerk sign-in service.
const localMode = process.env.NEXT_PUBLIC_LOCAL_MODE === "true";

export default localMode ? () => NextResponse.next() : clerkMiddleware();

export const config = {
  matcher: [
    "/((?!api/(?:ephemeris|panchang|geocode|analysis|astrology|points|fixed-stars|muhurat|returns|timepoints|transit-calendar|prediction-transits)(?:$|/)|_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
  ],
};
