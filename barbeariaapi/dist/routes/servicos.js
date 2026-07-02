"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const express_1 = require("express");
const zod_1 = require("zod");
const prisma = new client_1.PrismaClient();
const router = (0, express_1.Router)();
const servicoSchema = zod_1.z.object({
    nome: zod_1.z.string().min(3),
    preco: zod_1.z.number().positive()
});
router.get('/', async (req, res) => {
    try {
        const servicos = await prisma.servico.findMany();
        res.status(200).json(servicos);
    }
    catch (error) {
        res.status(500).json({ erro: error });
    }
});
router.post('/', async (req, res) => {
    const valida = servicoSchema.safeParse(req.body);
    if (!valida.success)
        return res.status(400).json(valida.error);
    try {
        const servico = await prisma.servico.create({ data: valida.data });
        res.status(201).json(servico);
    }
    catch (error) {
        res.status(400).json({ erro: error });
    }
});
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const valida = servicoSchema.safeParse(req.body);
    if (!valida.success)
        return res.status(400).json(valida.error);
    try {
        const servico = await prisma.servico.update({
            where: { id: Number(id) },
            data: valida.data
        });
        res.status(200).json(servico);
    }
    catch (error) {
        res.status(400).json({ erro: error });
    }
});
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const servico = await prisma.servico.delete({ where: { id: Number(id) } });
        res.status(200).json(servico);
    }
    catch (error) {
        res.status(400).json({ erro: error });
    }
});
exports.default = router;
