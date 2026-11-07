import { RequestHandler } from "express";
import * as svc from "../services/eventService";

export const list: RequestHandler = async (req, res) => {
  const q = svc.listQuery.parse(req.query);
  res.json({ events: await svc.listEvents(q, req.user?.id) });
};
export const get: RequestHandler = async (req, res) => res.json({ event: await svc.getEvent(req.params.id as string, req.user?.id) });

export const register: RequestHandler = async (req, res) =>
  res.status(201).json(await svc.registerForEvent(req.user!.id, req.params.id as string, svc.registerBody.parse(req.body ?? {})));
export const unregister: RequestHandler = async (req, res) =>
  res.json(await svc.unregisterFromEvent(req.user!.id, req.params.id as string));

export const bookmark: RequestHandler = async (req, res) => res.json(await svc.setBookmark(req.user!.id, req.params.id as string, true));
export const unbookmark: RequestHandler = async (req, res) => res.json(await svc.setBookmark(req.user!.id, req.params.id as string, false));

export const create: RequestHandler = async (req, res) =>
  res.status(201).json({ event: await svc.createEvent(req.user!.id, svc.eventBody.parse(req.body)) });
export const update: RequestHandler = async (req, res) =>
  res.json({ event: await svc.updateEvent(req.params.id as string, req.user!, svc.eventBody.partial().parse(req.body)) });
export const remove: RequestHandler = async (req, res) => {
  await svc.deleteEvent(req.params.id as string, req.user!);
  res.status(204).end();
};
export const registrations: RequestHandler = async (req, res) =>
  res.json({ registrations: await svc.listRegistrations(req.params.id as string, req.user!) });
export const complete: RequestHandler = async (req, res) => res.json(await svc.completeEvent(req.params.id as string, req.user!));
