"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const express_1 = require("express");
const zod_1 = require("zod");
const prisma = new client_1.PrismaClient();
const router = (0, express_1.Router)();
const agendamentoSchema = zod_1.z.object({
    clienteId: zod_1.z.number(),
    profissionalId: zod_1.z.number(),
    servicoId: zod_1.z.number(),
    dataHora: zod_1.z.string()
});
router.get('/', async (req, res) => {
    try {
        const agendamentos = await prisma.agendamento.findMany({
            include: {
                cliente: true,
                profissional: true,
                servico: true,
                pagamento: true
            }
        });
        res.status(200).json(agendamentos);
    }
    catch (error) {
        res.status(500).json({ erro: error });
    }
});
router.post('/', async (req, res) => {
    const valida = agendamentoSchema.safeParse(req.body);
    if (!valida.success)
        return res.status(400).json(valida.error);
    const { clienteId, profissionalId, servicoId, dataHora } = valida.data;
    const conflito = await prisma.agendamento.findFirst({
        where: { profissionalId, dataHora: new Date(dataHora) }
    });
    if (conflito)
        return res.status(400).json({ erro: 'Horário indisponível para este profissional.' });
    try {
        const agendamento = await prisma.agendamento.create({
            data: {
                clienteId,
                profissionalId,
                servicoId,
                dataHora: new Date(dataHora)
            }
        });
        res.status(201).json(agendamento);
    }
    catch (error) {
        res.status(400).json({ erro: error });
    }
});
exports.default = router;
