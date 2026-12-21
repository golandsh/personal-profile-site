import { NextResponse } from "next/server";
import {
  buildProfileApiResponse,
  type ProfileApiResponse,
} from "@/lib/profile-api";

export const runtime = "nodejs";
export const dynamic = "force-static";

const PROFILE_API_HEADERS = {
  "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
} as const;

export function GET(): NextResponse<ProfileApiResponse> {
  return NextResponse.json(buildProfileApiResponse(), {
    status: 200,
    headers: PROFILE_API_HEADERS,
  });
}

export function OPTIONS(): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: PROFILE_API_HEADERS,
  });
}
