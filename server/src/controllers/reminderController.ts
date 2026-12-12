import { RequestHandler } from "express";
import { prisma } from "../config/db";
import { HttpError } from "../utils/httpError";

export const list: RequestHandler = async (req, res) => {
  const reminders = await prisma.reminder.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" } });
  res.json({ reminders, unread: reminders.filter((r) => !r.isRead).length });
};

export const markAllRead: RequestHandler = async (req, res) => {
  await prisma.reminder.updateMany({ where: { userId: req.user!.id, isRead: false }, data: { isRead: true } });
  res.json({ ok: true });
};

export const toggleRead: RequestHandler = async (req, res) => {
  const r = await prisma.reminder.findFirst({ where: { id: req.params.id as string, userId: req.user!.id } });
  if (!r) throw new HttpError(404, "Reminder not found");
  res.json({ reminder: await prisma.reminder.update({ where: { id: r.id }, data: { isRead: !r.isRead } }) });
};

export const remove: RequestHandler = async (req, res) => {
  await prisma.$transaction(async (tx) => {
    const reminder = await tx.reminder.delete({
      where: { id: req.params.id as string, userId: req.user!.id },
    });
    if (reminder.registrationId) {
      await tx.registration.update({ where: { id: reminder.registrationId }, data: { reminderEnabled: false } });
    }
  });
  res.status(204).end();
};
