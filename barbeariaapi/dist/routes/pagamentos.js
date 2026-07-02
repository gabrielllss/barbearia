"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const express_1 = require("express");
const zod_1 = require("zod");
const prisma = new client_1.PrismaClient();
const router = (0, express_1.Router)();
const pagamentoSchema = zod_1.z.object({
    agendamentoId: zod_1.z.number(),
    valor: zod_1.z.number().positive(),
    formaPagamento: zod_1.z.nativeEnum(client_1.FormaPagamento)
});
router.post('/', async (req, res) => {
    const valida = pagamentoSchema.safeParse(req.body);
    if (!valida.success)
        return res.status(400).json(valida.error);
    const { agendamentoId, valor, formaPagamento } = valida.data;
    try {
        const [pagamento, agendamento] = await prisma.$transaction([
            prisma.pagamento.create({ data: { agendamentoId, valor, formaPagamento } }),
            prisma.agendamento.update({
                where: { id: agendamentoId },
                data: { status: 'CONCLUÍDO' }
            })
        ]);
        res.status(201).json({ pagamento, agendamento });
    }
    catch (error) {
        res.status(400).json({ erro: error });
    }
});
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const pagamento = await prisma.pagamento.findUnique({ where: { id: Number(id) } });
        if (!pagamento)
            return res.status(404).json({ erro: 'Pagamento não encontrado' });
        const [pagamentoDel, agendamento] = await prisma.$transaction([
            prisma.pagamento.delete({ where: { id: Number(id) } }),
            prisma.agendamento.update({
                where: { id: pagamento.agendamentoId },
                data: { status: 'PENDENTE' }
            })
        ]);
        res.status(200).json({ pagamentoDel, agendamento });
    }
    catch (error) {
        res.status(400).json({ erro: error });
    }
});
router.get('/', async (req, res) => {
    try {
        const pagamentos = await prisma.pagamento.findMany({
            include: {
                agendamento: {
                    include: {
                        cliente: true,
                        profissional: true,
                        servico: true
                    }
                }
            }
        });
        res.status(200).json(pagamentos);
    }
    catch (error) {
        res.status(500).json({ erro: error });
    }
});
exports.default = router;
