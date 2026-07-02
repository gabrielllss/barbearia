"use strict";
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const auth_1 = require("../middleware/auth");
const prisma = new client_1.PrismaClient();
const router = (0, express_1.Router)();
const JWT_SECRET = process.env.JWT_SECRET || "troque_essa_chave";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1d";
const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS || 10);
function validatePasswordRules(password) {
    const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*\W).{8,}$/;
    return regex.test(password);
}
// Register
router.post("/register", async (req, res) => {
    try {
        const { nome, email, senha } = req.body;
        if (!nome || !email || !senha)
            return res.status(400).json({ erro: "Campos obrigatórios" });
        if (!validatePasswordRules(senha)) {
            return res.status(400).json({ erro: "Senha inválida: mínimo 8 caracteres, letras maiúsculas/minúsculas, números e símbolos." });
        }
        const existing = await prisma.usuario.findUnique({ where: { email } });
        if (existing)
            return res.status(409).json({ erro: "Usuário já cadastrado" });
        const hash = await bcrypt_1.default.hash(senha, SALT_ROUNDS);
        const novo = await prisma.usuario.create({
            data: { nome, email, senha: hash, role: 1, status: "INATIVO" }
        });
        await prisma.log.create({ data: { usuarioId: novo.id, acao: "CREATE_USER", detalhe: `Usuário ${novo.email} cadastrado` } });
        const { senha: _ } = novo, ret = __rest(novo, ["senha"]);
        return res.status(201).json(ret);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ erro: "Erro ao criar usuário" });
    }
});
// (role >= 2)
router.get("/listar", auth_1.verifyToken, (0, auth_1.requireRole)(2), async (req, res) => {
    try {
        const usuarios = await prisma.usuario.findMany({
            where: { deleted: false },
            select: { id: true, nome: true, email: true, role: true, status: true, createdAt: true, lastLogin: true }
        });
        return res.json(usuarios);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ erro: "Erro ao listar usuários" });
    }
});
// Login
router.post("/login", async (req, res) => {
    try {
        const { email, senha } = req.body;
        if (!email || !senha)
            return res.status(400).json({ erro: "Campos obrigatórios" });
        const usuario = await prisma.usuario.findUnique({ where: { email } });
        if (!usuario) {
            await prisma.log.create({ data: { acao: "LOGIN_FAIL", detalhe: `Tentativa com email desconhecido ${email}` } });
            return res.status(401).json({ erro: "Credenciais inválidas" });
        }
        if (usuario.deleted) {
            await prisma.log.create({ data: { usuarioId: usuario.id, acao: "LOGIN_FAIL_DELETED", detalhe: "Usuário deletado" } });
            return res.status(403).json({ erro: "Usuário deletado" });
        }
        // Optional: check blockedUntil
        if (usuario.blockedUntil && new Date() < usuario.blockedUntil) {
            return res.status(403).json({ erro: "Usuário bloqueado temporariamente" });
        }
        const match = await bcrypt_1.default.compare(senha, usuario.senha);
        if (!match) {
            // increment failedAttempts and optional block
            await prisma.usuario.update({
                where: { id: usuario.id },
                data: { failedAttempts: usuario.failedAttempts + 1 }
            });
            await prisma.log.create({ data: { usuarioId: usuario.id, acao: "LOGIN_FAIL", detalhe: "Senha incorreta" } });
            return res.status(401).json({ erro: "Credenciais inválidas" });
        }
        // reset failedAttempts and update lastLogin
        await prisma.usuario.update({ where: { id: usuario.id }, data: { failedAttempts: 0, lastLogin: new Date() } });
        const token = jsonwebtoken_1.default.sign({ id: usuario.id, role: usuario.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
        await prisma.log.create({ data: { usuarioId: usuario.id, acao: "LOGIN_SUCCESS", detalhe: "Login realizado" } });
        return res.json({ token, lastLogin: usuario.lastLogin ? usuario.lastLogin : null });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ erro: "Erro no login" });
    }
});
//  (logar usuario)
router.post("/change-password", auth_1.verifyToken, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword)
            return res.status(400).json({ erro: "Campos obrigatórios" });
        const usuario = await prisma.usuario.findUnique({ where: { id: req.usuarioId } });
        if (!usuario)
            return res.status(404).json({ erro: "Usuário não encontrado" });
        const ok = await bcrypt_1.default.compare(currentPassword, usuario.senha);
        if (!ok) {
            await prisma.log.create({ data: { usuarioId: usuario.id, acao: "CHANGE_PASS_FAIL", detalhe: "Senha atual inválida" } });
            return res.status(401).json({ erro: "Senha atual incorreta" });
        }
        if (!validatePasswordRules(newPassword)) {
            return res.status(400).json({ erro: "Nova senha não atende às regras de segurança" });
        }
        const hash = await bcrypt_1.default.hash(newPassword, SALT_ROUNDS);
        await prisma.usuario.update({ where: { id: usuario.id }, data: { senha: hash } });
        await prisma.log.create({ data: { usuarioId: usuario.id, acao: "CHANGE_PASS", detalhe: "Senha alterada com sucesso" } });
        return res.json({ msg: "Senha alterada" });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ erro: "Erro ao alterar senha" });
    }
});
// delete user (role >=3)
router.delete("/:id", auth_1.verifyToken, (0, auth_1.requireRole)(3), async (req, res) => {
    try {
        const id = Number(req.params.id);
        const usuario = await prisma.usuario.findUnique({ where: { id } });
        if (!usuario)
            return res.status(404).json({ erro: "Usuário não encontrado" });
        await prisma.usuario.update({ where: { id }, data: { deleted: true, deletedAt: new Date() } });
        await prisma.log.create({ data: { usuarioId: req.usuarioId, acao: "SOFT_DELETE_USER", detalhe: `Usuario ${id} marcado como deleted` } });
        return res.json({ msg: "Usuário removido (soft delete)" });
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ erro: "Erro ao deletar usuário" });
    }
});
exports.default = router;
