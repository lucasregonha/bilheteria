import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    try {
        const { eventId, seatIds } = await req.json();
        console.log("Checkout request:", { eventId, seatIds, userId: (session.user as any).id });

        if (!seatIds || seatIds.length === 0) {
            return NextResponse.json({ message: "Nenhum assento selecionado" }, { status: 400 });
        }

        // Fetch event to get price
        const event = await prisma.event.findUnique({
            where: { id: eventId }
        });

        if (!event) {
            return NextResponse.json({ message: "Evento não encontrado" }, { status: 404 });
        }

        const totalAmount = event.basePrice * seatIds.length;

        const order = await prisma.order.create({
            data: {
                userId: (session.user as any).id,
                status: 'COMPLETED',
                totalAmount: totalAmount,
                tickets: {
                    create: seatIds.map((seatId: string) => ({
                        seatId,
                        status: 'ACTIVE'
                    }))
                }
            }
        });

        console.log("Order created successfully:", order.id);

        await prisma.seat.updateMany({
            where: { id: { in: seatIds } },
            data: { status: 'SOLD' }
        });

        return NextResponse.json({ orderId: order.id });
    } catch (error: any) {
        console.error("FULL Checkout error:", JSON.stringify(error, null, 2));
        console.error("Error Message:", error.message);
        console.error("Error Stack:", error.stack);

        return NextResponse.json({
            message: "Erro ao processar a compra dos ingressos.",
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        }, { status: 500 });
    }
}
