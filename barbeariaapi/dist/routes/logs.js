"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const auth_1 = require("../middleware/auth");
const prisma = new client_1.PrismaClient();
const router = (0, express_1.Router)();
router.get("/", auth_1.verifyToken, (0, auth_1.requireRole)(3), async (req, res) => {
    try {
        const logs = await prisma.log.findMany({
            orderBy: { createdAt: "desc" },
            take: 200,
            include: { usuario: { select: { id: true, nome: true, email: true } } }
        });
        return res.json(logs);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ erro: "Erro ao buscar logs" });
    }
});
exports.default = router;
