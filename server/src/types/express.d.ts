declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: "STUDENT" | "ORGANIZER" | "ADMIN" };
    }
  }
}
export {};
