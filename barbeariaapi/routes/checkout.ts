import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { stripe } from "../services/stripe";

const router = Router();
const prisma = new PrismaClient();

router.post("/", async (req, res) => {
  try {
    const { clienteId, profissionalId, servicoId, dataHora } = req.body;

    const servico = await prisma.servico.findUnique({
      where: { id: servicoId }
    });

    if (!servico) {
      return res.status(404).json({ erro: "Serviço não encontrado" });
    }

    const valorEmCentavos = Math.round(Number(servico.preco) * 100);

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "brl",
            product_data: {
              name: `${servico.nome} - Barbearia`
            },
            unit_amount: valorEmCentavos
          },
          quantity: 1
        }
      ],
      success_url: `${process.env.FRONT_URL || "http://localhost:5173"}/sucesso?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONT_URL || "http://localhost:5173"}/cancelado`,
      metadata: {
        clienteId: String(clienteId),
        profissionalId: String(profissionalId),
        servicoId: String(servicoId),
        dataHora
      }
    });

    if (!session.url) {
      return res.status(500).json({ erro: "Não foi possível gerar a URL do checkout." });
    }

    return res.json({ url: session.url });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ erro: "Erro ao criar checkout" });
  }
});

export default router;