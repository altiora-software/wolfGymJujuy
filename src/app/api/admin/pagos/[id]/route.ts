import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { exigirRol } from "@/lib/auth";

export const runtime = "nodejs";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await exigirRol("ADMIN");
  if (error) return error;
  const { id } = await params;
  try {
    await prisma.pago.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ message: "No se pudo eliminar el pago." }, { status: 500 });
  }
}
