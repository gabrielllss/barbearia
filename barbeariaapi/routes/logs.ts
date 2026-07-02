import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { verifyToken, requireRole } from "../middleware/auth";

const prisma = new PrismaClient();
const router = Router();

router.get("/", verifyToken, requireRole(3), async (req, res) => {
  try {
    const logs = await prisma.log.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { usuario: { select: { id: true, nome: true, email: true } } }
    });
    return res.json(logs);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro ao buscar logs" });
  }
});

export default router;
