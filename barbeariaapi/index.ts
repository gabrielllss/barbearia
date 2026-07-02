import 'dotenv/config'
import express, { Request, Response } from 'express'
import bcrypt from 'bcrypt'
import { PrismaClient } from '@prisma/client'
import routesClientes from './routes/clientes'
import routesProfissionais from './routes/profissionais'
import routesServicos from './routes/servicos'
import routesAgendamentos from './routes/agendamentos'
import routesPagamentos from './routes/pagamentos'
import routesEmail from './routes/email'
import authRoutes from './routes/auth'
import logsRoutes from './routes/logs'
import backupRoutes from './routes/backup'
import checkoutRoutes from "./routes/checkout";
import webhookRoutes from "./routes/webhook"; 

const app = express()
const port = 3001
const prisma = new PrismaClient()

app.use(
  "/webhook",
  webhookRoutes
);

app.use(express.json())

app.use('/clientes', routesClientes)
app.use('/profissionais', routesProfissionais)
app.use('/servicos', routesServicos)
app.use('/agendamentos', routesAgendamentos)
app.use('/pagamentos', routesPagamentos)
app.use('/email', routesEmail)

app.use('/auth', authRoutes)
app.use('/logs', logsRoutes)
app.use('/backup', backupRoutes)
app.use("/checkout", checkoutRoutes);




async function seedBaseData() {
  const adminEmail = 'admin@barbearia.com'
  const profissionalEmail = 'profissional@barbearia.com'
  const clienteEmail = 'cliente@barbearia.com'

  const adminHash = await bcrypt.hash('Admin@123', 10)
  await prisma.usuario.upsert({
    where: { email: adminEmail },
    update: { senha: adminHash, role: 3, status: 'ATIVO', nome: 'Admin Barbearia' },
    create: {
      nome: 'Admin Barbearia',
      email: adminEmail,
      senha: adminHash,
      role: 3,
      status: 'ATIVO'
    }
  })

  const profissionalHash = await bcrypt.hash('Profissional@123', 10)
  await prisma.usuario.upsert({
    where: { email: profissionalEmail },
    update: { senha: profissionalHash, role: 2, status: 'ATIVO', nome: 'Profissional Barbearia' },
    create: {
      nome: 'Profissional Barbearia',
      email: profissionalEmail,
      senha: profissionalHash,
      role: 2,
      status: 'ATIVO'
    }
  })

  const clienteHash = await bcrypt.hash('Cliente@123', 10)
  await prisma.usuario.upsert({
    where: { email: clienteEmail },
    update: { senha: clienteHash, role: 1, status: 'ATIVO', nome: 'Cliente Barbearia' },
    create: {
      nome: 'Cliente Barbearia',
      email: clienteEmail,
      senha: clienteHash,
      role: 1,
      status: 'ATIVO'
    }
  })

  const existingServices = await prisma.servico.findMany({ take: 5 })
  if (existingServices.length === 0) {
    await prisma.servico.createMany({
      data: [
        { nome: 'Corte Clássico', preco: 45 },
        { nome: 'Barba Completa', preco: 35 },
        { nome: 'Corte + Barba', preco: 70 }
      ]
    })
  }

  const existingProfessionals = await prisma.profissional.findMany({ take: 5 })
  if (existingProfessionals.length === 0) {
    await prisma.profissional.createMany({
      data: [
        { nome: 'Carlos', especialidade: 'Cortes clássicos' },
        { nome: 'Bruno', especialidade: 'Barbas' },
        { nome: 'Mateus', especialidade: 'Estilo moderno' }
      ]
    })
  }
}

app.get('/', (req: Request, res: Response) => {
  res.send('💈 API da Barbearia - Trabalho ADS 2025')
})

seedBaseData()
  .then(() => {
    app.listen(port, () => console.log(`Servidor rodando na porta ${port}`))
  })
  .catch((error) => {
    console.error('Erro ao popular dados iniciais:', error)
    app.listen(port, () => console.log(`Servidor rodando na porta ${port}`))
  })
