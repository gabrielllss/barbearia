import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";


const JWT_SECRET = process.env.JWT_SECRET || "troque_essa_chave";

export interface AuthRequest extends Request {
  usuarioId?: number;
  role?: number;
}

export const verifyToken = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ erro: "Token não informado" });

  const parts = authHeader.split(" ");
  if (parts.length !== 2) return res.status(401).json({ erro: "Token inválido" });

  const [scheme, token] = parts;
  if (!/^Bearer$/i.test(scheme)) return res.status(401).json({ erro: "Token mal formatado" });

  try {
    const payload = jwt.verify(token, JWT_SECRET) as any;
    req.usuarioId = payload.id;
    req.role = payload.role;
    next();
  } catch (err) {
    return res.status(401).json({ erro: "Token inválido ou expirado" });
  }
};

export const requireRole = (minRole: number) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (typeof req.role === "undefined") return res.status(401).json({ erro: "Sem role" });
    if (req.role < minRole) return res.status(403).json({ erro: "Acesso negado" });
    next();
  };
};
