import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { NextResponse } from "next/server";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
    const session = await getServerSession(authOptions);
    const { id } = await params;

    if (!session || (session.user as any).role !== 'ADMIN') {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const ticket = await prisma.ticket.findUnique({
        where: { id },
        include: { seat: true }
    });

    if (ticket) {
        // Mark seat as available
        await prisma.seat.update({
            where: { id: ticket.seatId },
            data: { status: 'AVAILABLE' }
        });

        // Delete ticket
        await prisma.ticket.delete({ where: { id } });
    }

    return NextResponse.json({ success: true });
}
