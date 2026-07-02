import { PrismaClient } from '@prisma/client'
import { Router } from 'express'
import { z } from 'zod'

const prisma = new PrismaClient()
const router = Router()

const agendamentoSchema = z.object({
  clienteId: z.number(),
  profissionalId: z.number(),
  servicoId: z.number(),
  dataHora: z.string()
})

router.get('/', async (req, res) => {
  try {
    const hoje = req.query.hoje === 'true'

    const where = hoje
      ? {
          dataHora: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
            lte: new Date(new Date().setHours(23, 59, 59, 999))
          }
        }
      : {}

    const agendamentos = await prisma.agendamento.findMany({
      where,
      include: {
        cliente: true,
        profissional: true,
        servico: true,
        pagamento: true
      },
      orderBy: {
        dataHora: 'asc'
      }
    })
    res.status(200).json(agendamentos)
  } catch (error) {
    res.status(500).json({ erro: error })
  }
})

router.post('/', async (req, res) => {
  const valida = agendamentoSchema.safeParse(req.body)
  if (!valida.success) return res.status(400).json(valida.error)

  const { clienteId, profissionalId, servicoId, dataHora } = valida.data

  const conflito = await prisma.agendamento.findFirst({
    where: { profissionalId, dataHora: new Date(dataHora) }
  })
  if (conflito)
    return res.status(400).json({ erro: 'Horário indisponível para este profissional.' })

  try {
    const agendamento = await prisma.agendamento.create({
      data: {
        clienteId,
        profissionalId,
        servicoId,
        dataHora: new Date(dataHora)
      }
    })
    res.status(201).json(agendamento)
  } catch (error) {
    res.status(400).json({ erro: error })
  }
})

export default router
