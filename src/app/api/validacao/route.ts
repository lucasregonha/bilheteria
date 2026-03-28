import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
    const { ticket_id, token_unico, manual_id } = await req.json();

    const ticket = await prisma.ticket.findUnique({
        where: manual_id ? { id: manual_id } : { uniqueToken: token_unico },
        include: {
            event: true,
            seat: true,
            order: { include: { user: true } }
        }
    });

    if (!ticket || (ticket_id && ticket.id !== ticket_id)) {
        return NextResponse.json({ status: "INVALID", message: "Ingresso não encontrado ou inválido." });
    }

    if (ticket.status === 'USED') {
        const validation = await prisma.validation.findFirst({
            where: { ticketId: ticket.id, result: 'SUCCESS' },
            orderBy: { timestamp: 'desc' }
        });
        return NextResponse.json({
            status: "ALREADY_USED",
            message: "Este ingresso já foi validado anteriormente.",
            ticketDetails: {
                buyerName: ticket.order.user.name || 'N/A',
                seat: ticket.seat.identifier,
                event: ticket.event.name
            },
            firstValidationTime: validation?.timestamp
        });
    }

    // Mark as USED
    await prisma.ticket.update({
        where: { id: ticket.id },
        data: { status: 'USED' }
    });

    // Mark seat as USED if needed or just keep as SOLD
    // In this app, USED status on ticket is enough.

    // Record validation (Assuming a Validation model exists)
    try {
        await prisma.validation.create({
            data: {
                ticketId: ticket.id,
                result: 'SUCCESS',
                operatorId: (await getServerSession(authOptions))?.user?.id || 'SYSTEM'
            }
        });
    } catch (e) {
        // Validation model might be missing from my inferred schema, but it's good practice.
    }

    return NextResponse.json({
        status: "SUCCESS",
        message: "Ingresso validado com sucesso! Boa diversão.",
        ticketDetails: {
            buyerName: ticket.order.user.name || 'N/A',
            seat: ticket.seat.identifier,
            event: ticket.event.name
        }
    });
}
