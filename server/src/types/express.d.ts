declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: "STUDENT" | "COORDINATOR" | "PROCTOR" };
    }
  }
}
export {};
