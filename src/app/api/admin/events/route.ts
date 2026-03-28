import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { NextResponse } from "next/server";

export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== 'ADMIN') {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const events = await prisma.event.findMany({
        include: {
            _count: {
                select: { seats: true }
            },
            seats: {
                where: { status: 'SOLD' },
                select: { id: true }
            }
        },
        orderBy: { date: 'asc' }
    });

    // Refine data to flatten the ticket count
    const refinedEvents = events.map(event => ({
        ...event,
        _count: {
            seats: event._count.seats,
            tickets: event.seats.length
        },
        seats: undefined // Optional: remove the seats array to reduce response size
    }));

    return NextResponse.json(refinedEvents);
}

export async function POST(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== 'ADMIN') {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { name, date, location, locationUrl, description, basePrice, rows, seatsPerRow } = await req.json();

    const event = await prisma.event.create({
        data: {
            name,
            date: new Date(date),
            location,
            locationUrl,
            description,
            basePrice,
            seats: {
                create: Array.from({ length: rows * seatsPerRow }).map((_, i) => {
                    const rowLabel = String.fromCharCode(65 + Math.floor(i / seatsPerRow));
                    const seatNum = (i % seatsPerRow) + 1;
                    return {
                        identifier: `${rowLabel}${seatNum}`,
                        status: 'AVAILABLE'
                    };
                })
            }
        }
    });

    return NextResponse.json(event);
}
