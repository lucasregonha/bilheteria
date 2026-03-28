import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import QRCode from "qrcode";

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
    const { token } = await params;

    const ticket = await prisma.ticket.findUnique({
        where: { uniqueToken: token },
        include: {
            seat: {
                include: {
                    event: true
                }
            },
            order: { include: { user: true } }
        }
    });

    if (!ticket) {
        return new NextResponse("Not Found", { status: 404 });
    }

    try {
        // Create PDF
        const pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage([400, 600]);
        const { width, height } = page.getSize();
        const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

        // Colors
        const primaryColor = rgb(0.388, 0.4, 0.945); // #6366f1 (Indigo-500 ish)
        const lightGray = rgb(0.96, 0.96, 0.98);
        const darkText = rgb(0.12, 0.16, 0.23);
        const mutedText = rgb(0.4, 0.45, 0.5);

        // Header Bar
        page.drawRectangle({
            x: 0,
            y: height - 100,
            width: width,
            height: 100,
            color: primaryColor,
        });

        const headerText = 'INGRESSO DIGITAL';
        const headerTextWidth = fontBold.widthOfTextAtSize(headerText, 24);
        page.drawText(headerText, {
            x: (width - headerTextWidth) / 2,
            y: height - 60,
            size: 24,
            font: fontBold,
            color: rgb(1, 1, 1),
        });

        // Event Info
        page.drawText(ticket.seat.event.name, {
            x: 40,
            y: height - 140,
            size: 20,
            font: fontBold,
            color: darkText,
        });

        const formattedDate = new Date(ticket.seat.event.date).toLocaleDateString("pt-BR", {
            day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });

        page.drawText(`Data: ${formattedDate}`, {
            x: 40,
            y: height - 170,
            size: 11,
            font: fontRegular,
            color: mutedText,
        });

        page.drawText(`Local: ${ticket.seat.event.location}`, {
            x: 40,
            y: height - 190,
            size: 11,
            font: fontRegular,
            color: mutedText,
        });

        // Info Box (Gray)
        const boxY = height - 280;
        const boxHeight = 60;
        page.drawRectangle({
            x: 40,
            y: boxY,
            width: width - 80,
            height: boxHeight,
            color: lightGray,
            borderColor: rgb(0.9, 0.9, 0.92),
            borderWidth: 1,
        });

        // Box Content - Left Half: Seat
        page.drawText('ASSENTO', {
            x: 60,
            y: boxY + 40,
            size: 9,
            font: fontRegular,
            color: primaryColor,
        });
        page.drawText(ticket.seat.identifier, {
            x: 60,
            y: boxY + 15,
            size: 18,
            font: fontBold,
            color: primaryColor,
        });

        // Box Content - Right Half: Buyer
        page.drawText('COMPRADOR', {
            x: 190,
            y: boxY + 40,
            size: 9,
            font: fontRegular,
            color: mutedText,
        });
        const buyerName = ticket.order.user.name || 'Convidado';
        page.drawText(buyerName, {
            x: 190,
            y: boxY + 15,
            size: 14,
            font: fontBold,
            color: darkText,
        });

        // Generate QR Code
        const qrPayload = JSON.stringify({
            ticket_id: ticket.id,
            token_unico: ticket.uniqueToken,
            evento_id: ticket.seat.eventId
        });

        const qrCodeDataUrl = await QRCode.toDataURL(qrPayload, {
            errorCorrectionLevel: 'M',
            margin: 1,
            width: 600
        });

        const qrBuffer = Buffer.from(qrCodeDataUrl.split(',')[1], 'base64');

        // Embed QR Code
        const qrImage = await pdfDoc.embedPng(qrBuffer);
        const qrSize = 180;
        page.drawImage(qrImage, {
            x: (width - qrSize) / 2,
            y: height - 510,
            width: qrSize,
            height: qrSize,
        });

        // Instruction Text
        const instructionText = 'Apresente este código na entrada do evento';
        const instructionWidth = fontRegular.widthOfTextAtSize(instructionText, 10);
        page.drawText(instructionText, {
            x: (width - instructionWidth) / 2,
            y: height - 530,
            size: 10,
            font: fontRegular,
            color: mutedText,
        });

        // Footer ID
        const idText = `ID: ${ticket.id.toUpperCase()}`;
        const idTextWidth = fontRegular.widthOfTextAtSize(idText, 7);
        page.drawText(idText, {
            x: (width - idTextWidth) / 2,
            y: 40,
            size: 7,
            font: fontRegular,
            color: rgb(0.7, 0.7, 0.7),
        });

        const pdfBytes = await pdfDoc.save();

        return new NextResponse(Buffer.from(pdfBytes), {
            headers: {
                "Content-Type": "application/pdf",
                "Content-Disposition": `attachment; filename="ingresso-${ticket.seat.identifier}.pdf"`
            }
        });
    } catch (error) {
        console.error("PDF generation error:", error);
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}
