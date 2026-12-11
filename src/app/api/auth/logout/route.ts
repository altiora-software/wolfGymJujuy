import { NextResponse } from "next/server";
import { COOKIE_SESION } from "@/lib/auth";
import { registrarEvento } from "@/lib/analitica";

export async function POST(req: Request) {
  registrarEvento({ tipo: "logout", req });
  const res = NextResponse.json({ success: true });
  res.cookies.set(COOKIE_SESION, "", { path: "/", maxAge: 0 });
  return res;
}
