"use server";

import prisma from "@/db/prisma";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";

export async function isUserSubscribed(){
    const {getUser} = getKindeServerSession();
    const user = await getUser();

    if(!user){
        console.log("User not found");
        return {success: false, error: "User not found"};
    }

    const existingUser = await prisma.user.findUnique({
        where: {id: user.id},
    });

    if(!existingUser){
        console.log("User not found in DB");
        return {success: false, error: "User not found"};
    }

    //if user is subscribed, return true and the plan
    console.log("User found in DB");
    return {success: true, subscribed: existingUser.plan === "premium"};
}