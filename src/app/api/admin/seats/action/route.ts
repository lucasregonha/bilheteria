import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
    const session = await getServerSession(authOptions);

    if (!session || !session.user || (session.user as any).role !== 'ADMIN') {
        return NextResponse.json({ message: "Não autorizado" }, { status: 401 });
    }

    try {
        const { seatIds, action, eventId } = await req.json();

        if (!seatIds || !Array.isArray(seatIds) || seatIds.length === 0) {
            return NextResponse.json({ message: "Assentos inválidos" }, { status: 400 });
        }

        if (action === 'RESERVE') {
            await prisma.seat.updateMany({
                where: { id: { in: seatIds }, eventId },
                data: { status: 'RESERVED' }
            });
            return NextResponse.json({ message: "Assentos reservados com sucesso" });
        }

        if (action === 'CANCEL_RESERVATION') {
            await prisma.seat.updateMany({
                where: { id: { in: seatIds }, eventId, status: 'RESERVED' },
                data: { status: 'AVAILABLE' }
            });
            return NextResponse.json({ message: "Reservas canceladas" });
        }

        if (action === 'SELL') {
            // Create an admin order
            const totalAmount = 0;

            const order = await prisma.order.create({
                data: {
                    userId: (session.user as any).id,
                    status: 'COMPLETED',
                    totalAmount,
                    tickets: {
                        create: seatIds.map(seatId => ({
                            status: 'ACTIVE',
                            uniqueToken: 'ADM-' + Math.random().toString(36).substring(2, 11).toUpperCase() + Date.now().toString(36).toUpperCase(),
                            seat: { connect: { id: seatId } }
                        }))
                    }
                }
            });

            // Update seats to SOLD
            await prisma.seat.updateMany({
                where: { id: { in: seatIds }, eventId },
                data: { status: 'SOLD' }
            });

            return NextResponse.json({ message: "Venda realizada com sucesso", orderId: order.id });
        }

        return NextResponse.json({ message: "Ação inválida" }, { status: 400 });

    } catch (error: any) {
        console.error("Admin Seat Action Error:", error);
        return NextResponse.json({ message: "Erro interno do servidor" }, { status: 500 });
    }
}
