import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== 'ADMIN') {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { seatIds, status } = await req.json();

    await prisma.seat.updateMany({
        where: { id: { in: seatIds } },
        data: { status }
    });

    return NextResponse.json({ success: true });
}
