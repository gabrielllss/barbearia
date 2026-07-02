import { PrismaClient } from '@prisma/client'
import { Router } from 'express'
import { z } from 'zod'
import { requireRole, verifyToken } from '../middleware/auth'

const prisma = new PrismaClient()
const router = Router()

const profissionalSchema = z.object({
  nome: z.string().min(3),
  especialidade: z.string().optional()
})

router.get('/', async (req, res) => {
  try {
    const profissionais = await prisma.profissional.findMany()
    res.status(200).json(profissionais)
  } catch (error) {
    res.status(500).json({ erro: error })
  }
})

router.post('/', verifyToken, requireRole(3), async (req, res) => {
  const valida = profissionalSchema.safeParse(req.body)
  if (!valida.success) return res.status(400).json(valida.error)

  try {
    const profissional = await prisma.profissional.create({ data: valida.data })
    res.status(201).json(profissional)
  } catch (error) {
    res.status(400).json({ erro: error })
  }
})

router.put('/:id', verifyToken, requireRole(3), async (req, res) => {
  const { id } = req.params
  const valida = profissionalSchema.safeParse(req.body)
  if (!valida.success) return res.status(400).json(valida.error)

  try {
    const profissional = await prisma.profissional.update({
      where: { id: Number(id) },
      data: valida.data
    })
    res.status(200).json(profissional)
  } catch (error) {
    res.status(400).json({ erro: error })
  }
})

router.delete('/:id', verifyToken, requireRole(3), async (req, res) => {
  const { id } = req.params
  try {
    const profissional = await prisma.profissional.delete({ where: { id: Number(id) } })
    res.status(200).json(profissional)
  } catch (error) {
    res.status(400).json({ erro: error })
  }
})

export default router
