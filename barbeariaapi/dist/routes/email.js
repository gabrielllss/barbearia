"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const express_1 = require("express");
const nodemailer_1 = __importDefault(require("nodemailer"));
const prisma = new client_1.PrismaClient();
const router = (0, express_1.Router)();
const transporter = nodemailer_1.default.createTransport({
    host: "sandbox.smtp.mailtrap.io",
    port: 2525,
    auth: {
        user: process.env.MAILTRAP_EMAIL,
        pass: process.env.MAILTRAP_SENHA
    }
});
router.get('/:id', async (req, res) => {
    const { id } = req.params;
    const cliente = await prisma.cliente.findUnique({
        where: { id: Number(id) },
        include: {
            agendamentos: {
                include: {
                    servico: true,
                    profissional: true,
                    pagamento: true
                }
            }
        }
    });
    if (!cliente)
        return res.status(404).json({ erro: 'Cliente não encontrado' });
    let html = `
    <h2>Relatório de Agendamentos - ${cliente.nome}</h2>
    <table border="1" cellpadding="8" cellspacing="0">
      <tr><th>Data</th><th>Serviço</th><th>Profissional</th><th>Status</th><th>Pagamento</th></tr>
  `;
    for (const ag of cliente.agendamentos) {
        html += `
      <tr>
        <td>${ag.dataHora.toLocaleString('pt-BR')}</td>
        <td>${ag.servico.nome}</td>
        <td>${ag.profissional.nome}</td>
        <td>${ag.status}</td>
        <td>${ag.pagamento ? ag.pagamento.valor.toFixed(2) : '—'}</td>
      </tr>`;
    }
    html += `</table>`;
    await transporter.sendMail({
        from: "Barbearia <barbearia@mailtrap.io>",
        to: cliente.email,
        subject: "Relatório de Agendamentos",
        html
    });
    res.status(200).json({ msg: 'E-mail enviado com sucesso!' });
});
exports.default = router;
