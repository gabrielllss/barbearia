import { PrismaClient } from '@prisma/client'
import { Router } from 'express'
import { z } from 'zod'
import { requireRole, verifyToken } from '../middleware/auth'

const prisma = new PrismaClient()
const router = Router()

const servicoSchema = z.object({
  nome: z.string().min(3),
  preco: z.number().positive()
})

router.get('/', async (req, res) => {
  try {
    const servicos = await prisma.servico.findMany()
    res.status(200).json(servicos)
  } catch (error) {
    res.status(500).json({ erro: error })
  }
})

router.post('/', verifyToken, requireRole(2), async (req, res) => {
  const valida = servicoSchema.safeParse(req.body)
  if (!valida.success) return res.status(400).json(valida.error)

  try {
    const servico = await prisma.servico.create({ data: valida.data })
    res.status(201).json(servico)
  } catch (error) {
    res.status(400).json({ erro: error })
  }
})

router.put('/:id', verifyToken, requireRole(2), async (req, res) => {
  const { id } = req.params
  const valida = servicoSchema.safeParse(req.body)
  if (!valida.success) return res.status(400).json(valida.error)

  try {
    const servico = await prisma.servico.update({
      where: { id: Number(id) },
      data: valida.data
    })
    res.status(200).json(servico)
  } catch (error) {
    res.status(400).json({ erro: error })
  }
})

router.delete('/:id', verifyToken, requireRole(2), async (req, res) => {
  const { id } = req.params
  try {
    const servico = await prisma.servico.delete({ where: { id: Number(id) } })
    res.status(200).json(servico)
  } catch (error) {
    res.status(400).json({ erro: error })
  }
})

export default router
