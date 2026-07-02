"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const express_1 = require("express");
const zod_1 = require("zod");
const prisma = new client_1.PrismaClient();
const router = (0, express_1.Router)();
const profissionalSchema = zod_1.z.object({
    nome: zod_1.z.string().min(3),
    especialidade: zod_1.z.string().optional()
});
router.get('/', async (req, res) => {
    try {
        const profissionais = await prisma.profissional.findMany();
        res.status(200).json(profissionais);
    }
    catch (error) {
        res.status(500).json({ erro: error });
    }
});
router.post('/', async (req, res) => {
    const valida = profissionalSchema.safeParse(req.body);
    if (!valida.success)
        return res.status(400).json(valida.error);
    try {
        const profissional = await prisma.profissional.create({ data: valida.data });
        res.status(201).json(profissional);
    }
    catch (error) {
        res.status(400).json({ erro: error });
    }
});
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const valida = profissionalSchema.safeParse(req.body);
    if (!valida.success)
        return res.status(400).json(valida.error);
    try {
        const profissional = await prisma.profissional.update({
            where: { id: Number(id) },
            data: valida.data
        });
        res.status(200).json(profissional);
    }
    catch (error) {
        res.status(400).json({ erro: error });
    }
});
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const profissional = await prisma.profissional.delete({ where: { id: Number(id) } });
        res.status(200).json(profissional);
    }
    catch (error) {
        res.status(400).json({ erro: error });
    }
});
exports.default = router;
