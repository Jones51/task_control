import { NextRequest, NextResponse } from "next/server";
import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";

const ses = new SESClient({
  region: process.env.AWS_SES_REGION || "us-east-1",
  credentials: {
    accessKeyId: process.env.AWS_SES_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.AWS_SES_SECRET_ACCESS_KEY || "",
  },
});

interface TarefaPendente {
  nome_da_tarefa: string;
  prioridade: string | null;
  deadline: string | null;
  detalhes: string | null;
}

interface NotificacaoPayload {
  destinatario: {
    nome: string;
    email: string;
  };
  tarefas: TarefaPendente[];
}

export async function POST(request: NextRequest) {
  try {
    const body: NotificacaoPayload = await request.json();
    const { destinatario, tarefas } = body;

    if (!destinatario?.email || !tarefas?.length) {
      return NextResponse.json(
        { error: "Destinatário e tarefas são obrigatórios" },
        { status: 400 }
      );
    }

    const tarefasHtml = tarefas
      .map((t) => {
        const prioridade = t.prioridade
          ? `<span style="color: ${t.prioridade === "Alta" ? "#dc2626" : t.prioridade === "Média" ? "#d97706" : "#16a34a"}; font-weight: bold;">[${t.prioridade}]</span>`
          : "";
        const deadline = t.deadline
          ? `<br/>📅 Prazo: ${new Date(t.deadline + "T00:00:00").toLocaleDateString("pt-BR")}`
          : "";
        const detalhes = t.detalhes ? `<br/>📝 ${t.detalhes}` : "";

        return `<li style="margin-bottom: 12px; padding: 12px; background: #f8fafc; border-radius: 8px; border-left: 3px solid #3b82f6;">
          <strong>${t.nome_da_tarefa}</strong> ${prioridade}${deadline}${detalhes}
        </li>`;
      })
      .join("");

    const htmlBody = `
      <div style="font-family: system-ui, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #1e293b;">📋 Tarefas Pendentes</h2>
        <p style="color: #64748b;">Olá <strong>${destinatario.nome}</strong>,</p>
        <p style="color: #64748b;">Você tem <strong>${tarefas.length}</strong> tarefa(s) pendente(s):</p>
        <ul style="list-style: none; padding: 0;">${tarefasHtml}</ul>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
        <p style="color: #94a3b8; font-size: 12px;">Enviado pelo Gerenciador de Tarefas</p>
      </div>
    `;

    const command = new SendEmailCommand({
      Source: process.env.AWS_SES_FROM_EMAIL || "",
      Destination: {
        ToAddresses: [destinatario.email],
      },
      Message: {
        Subject: {
          Data: `📋 Você tem ${tarefas.length} tarefa(s) pendente(s)`,
          Charset: "UTF-8",
        },
        Body: {
          Html: {
            Data: htmlBody,
            Charset: "UTF-8",
          },
        },
      },
    });

    await ses.send(command);

    return NextResponse.json({ success: true, message: "Email enviado com sucesso!" });
  } catch (error) {
    console.error("Erro ao enviar email:", error);
    return NextResponse.json(
      { error: "Erro ao enviar email: " + (error instanceof Error ? error.message : "Erro desconhecido") },
      { status: 500 }
    );
  }
}
