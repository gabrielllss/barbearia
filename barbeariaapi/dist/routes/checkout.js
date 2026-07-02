"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const stripe_1 = require("../services/stripe");
const router = (0, express_1.Router)();
const prisma = new client_1.PrismaClient();
router.post("/", async (req, res) => {
    try {
        const { clienteId, profissionalId, servicoId, dataHora } = req.body;
        const servico = await prisma.servico.findUnique({
            where: {
                id: servicoId
            }
        });
        if (!servico) {
            return res.status(404).json({
                erro: "Serviço não encontrado"
            });
        }
        const session = await stripe_1.stripe.checkout.sessions.create({
            payment_method_types: ["card"],
            mode: "payment",
            line_items: [
                {
                    price_data: {
                        currency: "brl",
                        product_data: {
                            name: `${servico.nome} - TESTE`
                        },
                        unit_amount: 100
                    },
                    quantity: 1
                }
            ],
            success_url: `${process.env.FRONT_URL}/sucesso`,
            cancel_url: `${process.env.FRONT_URL}/cancelado`,
            metadata: {
                clienteId: String(clienteId),
                profissionalId: String(profissionalId),
                servicoId: String(servicoId),
                dataHora
            }
        });
        return res.json({
            url: session.url
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            erro: "Erro ao criar checkout"
        });
    }
});
exports.default = router;
