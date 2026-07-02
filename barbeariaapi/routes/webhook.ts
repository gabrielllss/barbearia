import express from "express";
import { PrismaClient, FormaPagamento } from "@prisma/client";
import { stripe } from "../services/stripe";

const router = express.Router();
const prisma = new PrismaClient();

router.post(
  "/",
  express.raw({ type: "application/json" }),
  async (req, res) => {

    const sig = req.headers["stripe-signature"] as string;

    let event;

    try {

      event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET as string
      );

    } catch (err) {

      console.error("Webhook inválido:", err);

      return res.status(400).send("Webhook inválido");
    }

    try {

      if (event.type === "checkout.session.completed") {

        const session = event.data.object as any;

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

        const existingPayment = await prisma.pagamento.findFirst({
          where: { stripeSessionId: session.id }
        });

        if (existingPayment) {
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
            formaPagamento: FormaPagamento.CARTAO,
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

    } catch (err) {

      console.error(err);

      return res.sendStatus(500);
    }
  }
);

export default router;