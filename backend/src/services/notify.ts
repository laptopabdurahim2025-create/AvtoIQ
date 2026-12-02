import { prisma } from "../prisma/client";

export async function pushNotification(params: {
  userId: string;
  type?: "INFO" | "SUPPORT" | "DUEL" | "GROUP" | "MISSION" | "BADGE";
  title: string;
  body: string;
  link?: string;
}) {
  try {
    return await prisma.notification.create({
      data: {
        userId: params.userId,
        type: params.type || "INFO",
        title: params.title,
        body: params.body,
        link: params.link || null,
      },
    });
  } catch {
    return null;
  }
}
