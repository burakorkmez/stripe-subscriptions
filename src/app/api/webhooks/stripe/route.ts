import prisma from "@/db/prisma";
import { stripe } from "@/lib/stripe";
import Stripe from "stripe";

const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(req: Request) {
  const body = await req.text();

  const sig = req.headers.get("stripe-signature")!;
  let event: Stripe.Event;

  //try to get webhook signature
  try {
    event = stripe.webhooks.constructEvent(body, sig, WEBHOOK_SECRET);
  } catch (err: any) {
    console.log("Webhook Error:", err);
    return new Response(`Webhook Error: ${err}`, { status: 400 });
  }

  
  //if webhook is valid, handle the event
  try {
    switch (event.type) {



        case "checkout.session.completed":
            console.log("----------BEGIN CHECKOUT SESSION COMPLETED----------");
            const session = await stripe.checkout.sessions.retrieve(
                (event.data.object as Stripe.Checkout.Session).id,
                {
                    expand: ["line_items"],
                }
            );
            const customerId = session.customer as string;
            const customerDetails = session.customer_details;



            if( customerDetails?.email){
                const user = await prisma.user.findUnique({where: {email: customerDetails.email } });
                if(!user){ throw new Error("User not found");}

                //create a new stripe customer if they don't have one
                if(!user.stripeCustomerId){
                    await prisma.user.update({
                        where: {id: user.id},
                        data: { stripeCustomerId: customerId },
                    });
                }

                const lineItems = session.line_items?.data ||[];

                for (const item of lineItems){
                    const priceId = item.price?.id;
                    const isSubscription = item.price?.type === "recurring";

                    if(isSubscription){
                        //subscription purchase
                        let endDate = new Date();
                        if(priceId === process.env.STRIPE_MONTHLY_PRICE_ID){
                            endDate.setMonth(endDate.getMonth() + 1);
                        }else if(priceId === process.env.STRIPE_YEARLY_PRICE_ID){
                            endDate.setFullYear(endDate.getFullYear() + 1);
                        }else{
                            throw new Error("Invalid price ID");
                        }
                        
                        //create a new subscription, or update existing one all with the upsert method
                        await prisma.subscription.upsert({
                            where: {userId: user.id!},
                            create: {
                                userId: user.id,
                                startDate: new Date(),
                                endDate: endDate,
                                period: priceId === process.env.STRIPE_MONTHLY_PRICE_ID! ? "monthly" : "yearly",
                                plan: "premium",
                            },
                            update: {
                                plan: "premium",
                                period: priceId === process.env.STRIPE_MONTHLY_PRICE_ID! ? "monthly" : "yearly",
                                startDate: new Date(),
                                endDate: endDate,
                                
                            },
                            
                        });


                        //update user plan
                        await prisma.user.update({
                            where: {id: user.id},
                            data: {
                                plan: "premium",
                                stripeCustomerId: customerId,
                            },
                        });
                    }else{
                        //one time purchase
                    }
                }
            }   
        break;



        case "customer.subscription.deleted":
            const subscription = await stripe.subscriptions.retrieve((event.data.object as Stripe.Subscription).id);
            const user = await prisma.user.findFirst({where: {stripeCustomerId: subscription.customer as string}});

            console.log("----------BEGIN DELETE SUBSCRIPTION----------");
            console.log("subscription.customer", subscription.customer);

            if(user){
                console.log("User found for subscription deletion event", user);
                await prisma.user.update({
                    where: { id: user.id },
                    data: { plan: "free" , stripeCustomerId: null },
                });
            }else{
                console.log("User not found for subscription deletion event");
                throw new Error("User not found for subscription deletion event");
            }        
            console.log("----------END DELETE SUBSCRIPTION----------");
        break;




        default:
            console.log(`Unhandled event type ${event.type}`);
    }
  } catch (error) {
    console.error("Error processing webhook:", error);
    return new Response("Error processing webhook", { status: 500 });
  }
  return new Response("Webhook processed successfully", { status: 200 });
}

