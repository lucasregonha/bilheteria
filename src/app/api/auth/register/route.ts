import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
    try {
        const { name, email, password } = await req.json();

        if (!name || !email || !password) {
            return NextResponse.json({ message: "Dados insuficientes" }, { status: 400 });
        }

        const exists = await prisma.user.findUnique({
            where: { email }
        });

        if (exists) {
            return NextResponse.json({ message: "Usuário já existe" }, { status: 400 });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                name,
                email,
                passwordHash: hashedPassword,
                role: 'USER'
            }
        });

        return NextResponse.json(user);
    } catch (e: any) {
        console.error("Registration error:", e);
        return NextResponse.json({
            message: "Erro ao criar usuário no banco de dados. Verifique se as migrações do Prisma foram executadas.",
            error: e.message
        }, { status: 500 });
    }
}
