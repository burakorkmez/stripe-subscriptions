"use server";

import prisma from "@/db/prisma";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";

export async function checkAuthStatus() {
    const { getUser } = getKindeServerSession();
    const user = await getUser();

    if (!user) {
        return { success: false };
    }

    try {
        
        if (user?.email) {
            console.log('Logging in user: ', user.email);
        }
        
        const existingUser = await prisma.user.findUnique({
            where: {
                id: user.id,
            },
        });
        
        //signup
        if (!existingUser) {
            await prisma.user.create({
                data: {
                    id: user.id,
                    email: user.email!,
                    name: user.given_name + " " + user.family_name,
                    image: user.picture,
                },
            });
        }

        


        return { success: true };
    } catch (error) {
        console.error('Database operation failed:', error);
        return { success: false, error: 'Database operation failed' };
    }
}
