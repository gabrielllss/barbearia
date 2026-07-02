"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = exports.verifyToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const JWT_SECRET = process.env.JWT_SECRET || "troque_essa_chave";
const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader)
        return res.status(401).json({ erro: "Token não informado" });
    const parts = authHeader.split(" ");
    if (parts.length !== 2)
        return res.status(401).json({ erro: "Token inválido" });
    const [scheme, token] = parts;
    if (!/^Bearer$/i.test(scheme))
        return res.status(401).json({ erro: "Token mal formatado" });
    try {
        const payload = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        req.usuarioId = payload.id;
        req.role = payload.role;
        next();
    }
    catch (err) {
        return res.status(401).json({ erro: "Token inválido ou expirado" });
    }
};
exports.verifyToken = verifyToken;
const requireRole = (minRole) => {
    return (req, res, next) => {
        if (typeof req.role === "undefined")
            return res.status(401).json({ erro: "Sem role" });
        if (req.role < minRole)
            return res.status(403).json({ erro: "Acesso negado" });
        next();
    };
};
exports.requireRole = requireRole;
