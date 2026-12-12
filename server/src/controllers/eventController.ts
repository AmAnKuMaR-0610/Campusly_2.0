import { z } from "zod";
import { RequestHandler } from "express";
import * as svc from "../services/eventService";
import { uploadPublicImage } from "../services/storageService";
import { HttpError } from "../utils/httpError";

export const list: RequestHandler = async (req, res) => {
  const q = svc.listQuery.parse(req.query);
  res.json(await svc.listEvents(q, req.user?.id));
};

export const mine: RequestHandler = async (req, res) => {
  res.json({ events: await svc.listMyClubEvents(req.user!) });
};

export const get: RequestHandler = async (req, res) => {
  res.json({ event: await svc.getEvent(req.params.id as string, req.user?.id) });
};

export const register: RequestHandler = async (req, res) =>
  res.status(201).json(await svc.registerForEvent(req.user!.id, req.params.id as string, svc.registerBody.parse(req.body ?? {})));

export const unregister: RequestHandler = async (req, res) =>
  res.json(await svc.unregisterFromEvent(req.user!.id, req.params.id as string));

export const bookmark: RequestHandler = async (req, res) =>
  res.json(await svc.setBookmark(req.user!.id, req.params.id as string, true));

export const toggleBookmark: RequestHandler = async (req, res) =>
  res.json(await svc.toggleBookmark(req.user!.id, req.params.id as string));

export const unbookmark: RequestHandler = async (req, res) =>
  res.json(await svc.setBookmark(req.user!.id, req.params.id as string, false));

export const create: RequestHandler = async (req, res) =>
  res.status(201).json({ event: await svc.createEvent(req.user!, svc.eventBody.parse(req.body)) });

export const update: RequestHandler = async (req, res) =>
  res.json({ event: await svc.updateEvent(req.params.id as string, req.user!, svc.eventBody.partial().parse(req.body)) });

export const submit: RequestHandler = async (req, res) =>
  res.json({ event: await svc.submitEventForApproval(req.params.id as string, req.user!) });

export const uploadPoster: RequestHandler = async (req, res) => {
  if (!req.file) throw new HttpError(400, "Poster image file is required");
  await svc.assertCanManage(req.params.id as string, req.user!);
  const { url } = await uploadPublicImage("events", req.file);
  const event = await svc.setEventPoster(req.params.id as string, req.user!, url);
  res.json({ posterUrl: url, event });
};

export const remove: RequestHandler = async (req, res) => {
  await svc.deleteEvent(req.params.id as string, req.user!);
  res.status(204).end();
};

export const registrations: RequestHandler = async (req, res) =>
  res.json({ registrations: await svc.listRegistrations(req.params.id as string, req.user!) });

export const complete: RequestHandler = async (req, res) =>
  res.json(await svc.completeEvent(req.params.id as string, req.user!,
    z.object({ attendeeIds: z.array(z.string().min(1)).min(1) }).parse(req.body).attendeeIds));
