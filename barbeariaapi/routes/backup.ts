import { Router } from "express";
import { spawn } from "child_process";
import { verifyToken, requireRole } from "../middleware/auth";

const router = Router();

const DB_HOST = process.env.DB_HOST || "localhost";
const DB_USER = process.env.DB_USER || "root";
const DB_PASS = process.env.DB_PASS || "";
const DB_NAME = process.env.DB_NAME || "barbearia_db";

router.get("/download", verifyToken, requireRole(3), async (req, res) => {
  const filename = `backup_${DB_NAME}_${Date.now()}.sql`;
  res.setHeader("Content-disposition", `attachment; filename=${filename}`);
  res.setHeader("Content-type", "application/sql");

  const dump = spawn("mysqldump", ["-h", DB_HOST, "-u", DB_USER, `-p${DB_PASS}`, DB_NAME]);

  dump.stdout.pipe(res);

  dump.stderr.on("data", (data) => {
    console.error("mysqldump stderr:", data.toString());
  });

  dump.on("error", (err) => {
    console.error("Erro ao executar mysqldump:", err);
    res.status(500).json({ erro: "Erro ao gerar backup (ver logs do servidor)" });
  });
});

export default router;
