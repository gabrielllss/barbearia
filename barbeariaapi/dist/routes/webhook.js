"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const client_1 = require("@prisma/client");
const stripe_1 = require("../services/stripe");
const router = express_1.default.Router();
const prisma = new client_1.PrismaClient();
router.post("/", express_1.default.raw({ type: "application/json" }), async (req, res) => {
    const sig = req.headers["stripe-signature"];
    let event;
    try {
        event = stripe_1.stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    }
    catch (err) {
        console.error("Webhook inválido:", err);
        return res.status(400).send("Webhook inválido");
    }
    try {
        if (event.type === "checkout.session.completed") {
            const session = event.data.object;
            const clienteId = Number(session.metadata.clienteId);
            const profissionalId = Number(session.metadata.profissionalId);
            const servicoId = Number(session.metadata.servicoId);
            const dataHora = session.metadata.dataHora;
            const servico = await prisma.servico.findUnique({
                where: {
                    id: servicoId
                }
            });
            if (!servico) {
                return res.sendStatus(200);
            }
            const agendamento = await prisma.agendamento.create({
                data: {
                    clienteId,
                    profissionalId,
                    servicoId,
                    dataHora: new Date(dataHora),
                    status: "CONCLUÍDO"
                }
            });
            await prisma.pagamento.create({
                data: {
                    agendamentoId: agendamento.id,
                    valor: servico.preco,
                    formaPagamento: client_1.FormaPagamento.CARTAO,
                    status: "PAGO",
                    stripeSessionId: session.id
                }
            });
            await prisma.log.create({
                data: {
                    acao: "PAGAMENTO_STRIPE",
                    detalhe: `Pagamento aprovado para agendamento ${agendamento.id}`
                }
            });
            console.log(`Pagamento confirmado. Agendamento ${agendamento.id} criado.`);
        }
        return res.sendStatus(200);
    }
    catch (err) {
        console.error(err);
        return res.sendStatus(500);
    }
});
exports.default = router;
