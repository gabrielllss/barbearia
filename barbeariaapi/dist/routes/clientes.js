"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const express_1 = require("express");
const zod_1 = require("zod");
const prisma = new client_1.PrismaClient();
const router = (0, express_1.Router)();
const clienteSchema = zod_1.z.object({
    nome: zod_1.z.string().min(3, { message: 'Nome deve ter no mínimo 3 caracteres' }),
    email: zod_1.z.string().email({ message: 'E-mail inválido' }),
    telefone: zod_1.z.string().min(8, { message: 'Telefone deve ter no mínimo 8 dígitos' })
});
// 🔹 LISTAR TODOS
router.get('/', async (req, res) => {
    try {
        const clientes = await prisma.cliente.findMany();
        res.status(200).json(clientes);
    }
    catch (error) {
        res.status(500).json({ erro: error });
    }
});
// 🔹 CRIAR
router.post('/', async (req, res) => {
    const valida = clienteSchema.safeParse(req.body);
    if (!valida.success) {
        return res.status(400).json({ erro: valida.error.errors });
    }
    const { nome, email, telefone } = valida.data;
    try {
        const cliente = await prisma.cliente.create({
            data: { nome, email, telefone }
        });
        res.status(201).json(cliente);
    }
    catch (error) {
        res.status(400).json({ erro: error });
    }
});
// 🔹 ATUALIZAR
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const valida = clienteSchema.safeParse(req.body);
    if (!valida.success) {
        return res.status(400).json({ erro: valida.error.errors });
    }
    const { nome, email, telefone } = valida.data;
    try {
        const cliente = await prisma.cliente.update({
            where: { id: Number(id) },
            data: { nome, email, telefone }
        });
        res.status(200).json(cliente);
    }
    catch (error) {
        res.status(400).json({ erro: error });
    }
});
// 🔹 DELETAR
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const cliente = await prisma.cliente.delete({ where: { id: Number(id) } });
        res.status(200).json(cliente);
    }
    catch (error) {
        res.status(400).json({ erro: error });
    }
});
exports.default = router;
